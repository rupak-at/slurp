// Frame pacing while really travelling the whole loop, about 2.5 screens a second
import { launch, open, ready } from './lib.mjs';
const run = async (label, view, extra, throttle) => {
  const b = await launch(), p = await open(b, view, extra), c = await p.context().newCDPSession(p);
  if (throttle) await c.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await ready(p); await p.locator('.snd').click(); await p.waitForTimeout(500);
  const r = await p.evaluate(() => new Promise((res) => {
    const { S, lenis } = __slurp, f = [], T = 16000, seen = new Set(), slow = {}; let last = performance.now(), t0 = last; const cv = document.querySelector('canvas'), px0 = cv.width;
    const go = (t) => {
      const d = t - last; last = t; f.push(d); seen.add(S.stop); if (d > 34) slow[S.stop] = Math.round(d);
      // Step it by hand: with an infinite Lenis, scrollTo(end) takes the shortcut backwards
      lenis.scrollTo(Math.min(1, Math.max(0, t - t0) / T) * (S.loop - 5), { immediate: true, force: true });
      if (t - t0 < T) return requestAnimationFrame(go);
      f.sort((a, b) => a - b); const sum = f.reduce((a, b) => a + b, 0);
      res({ stops: seen.size, fps: +(1000 * f.length / sum).toFixed(1), p95: +f[(f.length * .95) | 0].toFixed(1), p99: +f[(f.length * .99) | 0].toFixed(1), max: +f.at(-1).toFixed(1), over33: f.filter((x) => x > 34).length, canvas: `${px0}->${cv.width}`, slow });
    };
    requestAnimationFrame(go);
  }));
  const ok = r.stops >= 40; console.log(ok ? label.padEnd(28) : 'INVALID, did not travel:', JSON.stringify(r)); if (!ok) process.exitCode = 1; await b.close();
};
const only = process.argv[2];
// One at a time on purpose: parallel runs would fight over the GPU and skew the numbers
if (!only || only === 'laptop') await run('laptop 1440 @2x', 'desktop', { deviceScaleFactor: 2 });
if (!only || only === 'wide') await run('monitor 2560x1300', 'wide', {});
if (!only || only === 'phone') await run('phone view, CPU slowed 4x', 'phone', { deviceScaleFactor: 3 }, 4);
