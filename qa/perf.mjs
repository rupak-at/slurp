// Frame pacing during a continuous scroll through the whole loop, per GPU / CPU budget
import { launch, open, ready } from './lib.mjs';
const run = async (label, angle, view, extra, throttle) => {
  const b = await launch(angle), p = await open(b, view, extra); 
  if (throttle) { const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: throttle }); }
  await ready(p); await p.waitForTimeout(500);
  const r = await p.evaluate(() => new Promise((res) => {
    const { S, lenis } = __slurp, f = []; let last = performance.now(), t0 = last; const cv = document.querySelector('canvas');
    const px0 = cv.width; lenis.scrollTo(S.loop - 5, { duration: 8, easing: (t) => t });
    const go = (t) => { f.push(t - last); last = t; if (t - t0 < 8000) requestAnimationFrame(go); else { f.sort((a, b) => a - b); const sum = f.reduce((a, b) => a + b, 0); res({ fps: +(1000 * f.length / sum).toFixed(1), p95: +f[(f.length * .95) | 0].toFixed(1), p99: +f[(f.length * .99) | 0].toFixed(1), max: +f.at(-1).toFixed(1), over33: f.filter((x) => x > 34).length, canvas: `${px0}->${cv.width}x${cv.height}` }); } };
    requestAnimationFrame(go);
  }));
  console.log(label.padEnd(34), JSON.stringify(r)); await b.close();
};
// One at a time on purpose: parallel runs would fight over the GPU and skew the numbers
await run('integrated AMD, 1440 @2x', 'gl-egl', 'desktop', { deviceScaleFactor: 2 });
await run('integrated AMD, 2560x1300', 'gl-egl', 'wide', {});
await run('phone view, CPU slowed 4x', 'gl-egl', 'phone', { deviceScaleFactor: 3 }, 4);
