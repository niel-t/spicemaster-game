// A frame meter for measuring on real devices (the OnePlus Pad, a PC): off unless asked for.
//   ?fps=1  turns it on (and remembers that on this device)   ?fps=0  turns it off again
// It times the frames the browser actually shows (its own requestAnimationFrame loop), so it counts every stall,
// whatever caused it: rendering, a build step, a texture upload, garbage collection.
//   line 1: fps over the last second, and the average frame time
//   line 2: the last 5 seconds: the worst frame, the 1% low (the frame time 99% of frames beat) and how many frames
//           took longer than 33 ms (each of those is at least one frame dropped at 60 fps)
//   line 3: since it started (or was last tapped): the worst frame and the frames over 33 / 100 ms; the pixel ratio
//           the game renders at, the auto-quality step (q0 = full quality) and how often the sun's shadow is redrawn (sh/2 = every
//           other frame); auto-quality steps these down when the device struggles
// Tap the meter to reset line 3, e.g. just before walking into a buurt or starting a raid.
const KEY = 'sme.fps';

function wanted() {
  try {
    const q = new URLSearchParams(location.search).get('fps');
    if (q === '1') localStorage.setItem(KEY, '1');
    if (q === '0') localStorage.removeItem(KEY);
    return localStorage.getItem(KEY) === '1';
  } catch (e) { return false; }
}

export function createFpsMeter(renderer, autoQ) {
  if (typeof document === 'undefined' || !wanted()) return null;
  const el = document.createElement('div');
  el.id = 'fpsmeter';
  el.style.cssText = 'position:fixed;top:4px;left:50%;transform:translateX(-50%);z-index:99999;padding:3px 8px;border-radius:6px;'
    + 'background:rgba(0,0,0,.72);color:#e8ffe8;font:11px/1.35 ui-monospace,Menlo,Consolas,monospace;white-space:pre;'
    + 'pointer-events:auto;cursor:pointer;user-select:none;-webkit-user-select:none;text-align:left';
  el.title = 'Tap to reset the session numbers';
  document.body.appendChild(el);

  const ring = new Float32Array(600); let n = 0, head = 0; // the last 600 frames (10 s at 60 fps), as [time, duration]
  const at = new Float64Array(600);
  let last = 0, worst = 0, over33 = 0, over100 = 0, frames = 0, since = performance.now(), shown = 0;
  el.addEventListener('click', () => { worst = 0; over33 = 0; over100 = 0; frames = 0; since = performance.now(); });

  let skip = false; document.addEventListener('visibilitychange', () => { skip = true; });
  const sorted = [];
  function draw(now) {
    let c1 = 0, s1 = 0, w5 = 0, o5 = 0; sorted.length = 0;
    for (let i = 0; i < n; i++) {
      const k = (head - 1 - i + ring.length) % ring.length, t = at[k], d = ring[k];
      if (now - t > 5000) break;
      if (now - t <= 1000) { c1++; s1 += d; }
      if (d > w5) w5 = d; if (d > 33.4) o5++; sorted.push(d);
    }
    sorted.sort((a, b) => a - b);
    const low = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))] : 0;
    const fps = s1 > 0 ? (1000 * c1) / s1 : 0, mins = Math.floor((now - since) / 60000), secs = Math.floor((now - since) / 1000) % 60;
    let pr = ''; try { pr = renderer && renderer.getPixelRatio ? ` · px ${renderer.getPixelRatio().toFixed(2)}` : ''; if (autoQ) pr += ` · q${autoQ.step} sh/${autoQ.shadowEvery}`; } catch (e) { /* none */ } // q: the auto-quality step (0 = full); sh/n: the shadow redrawn every n-th frame
    el.textContent = `${fps.toFixed(0).padStart(3)} fps · ${(c1 ? s1 / c1 : 0).toFixed(1)} ms avg\n`
      + `5 s: worst ${w5.toFixed(0)} ms · 1% low ${low.toFixed(0)} ms · >33ms ${o5}\n`
      + `${mins}:${String(secs).padStart(2, '0')}: worst ${worst.toFixed(0)} ms · >33ms ${over33} · >100ms ${over100} / ${frames}${pr}`;
  }

  function loop(t) {
    requestAnimationFrame(loop);
    if (last) {
      const d = t - last;
      if (!skip) { // a frame that spans a hidden tab is not a stutter; every other one counts, however long
        ring[head] = d; at[head] = t; head = (head + 1) % ring.length; n = Math.min(n + 1, ring.length);
        frames++; if (d > worst) worst = d; if (d > 33.4) over33++; if (d > 100) over100++;
      }
    }
    last = t; skip = document.hidden;
    if (t - shown > 250) { shown = t; draw(t); } // the text 4 times a second: cheap, and still readable
  }
  requestAnimationFrame(loop);
  return { el };
}
