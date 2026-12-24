// How long each scene takes to build, with the CPU slowed 4x
import { launch, open, ready } from './lib.mjs';
const b = await launch(), p = await open(b, 'phone'), c = await p.context().newCDPSession(p);
await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await ready(p);
const t0 = Date.now(); await p.waitForFunction(() => __slurp.stops.every((s) => s.group), null, { timeout: 40000 });
await p.evaluate(() => { window.__seen = new Set(); }); const r = await p.evaluate(() => __slurp.stops.map((s) => { let v = 0; s.group.traverse((m) => { if (m.isMesh && !__seen.has(m.geometry)) { __seen.add(m.geometry); v += m.geometry.attributes.position.count; } }); return [s.id, Math.round(s.ms), v]; }).sort((a, b) => b[1] - a[1]));
console.log('all built after', Date.now() - t0, 'ms; total', r.reduce((a, x) => a + x[1], 0), 'ms; unique vertices', r.reduce((a, x) => a + x[2], 0)); console.log(r.slice(0, 14).map((x) => x.join(' ')).join(' | ')); await b.close();
