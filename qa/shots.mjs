// node qa/shots.mjs desktop phone ... -> qa/out/<view>-NN.png, one per screenful
import { launch, open, ready, to } from './lib.mjs';
import fs from 'node:fs';
fs.mkdirSync('qa/out', { recursive: true });
const names = process.argv.slice(2), step = +(process.env.STEP || 0.8);
const b = await launch();
await Promise.all(names.map(async (n) => {
  const p = await open(b, n); await ready(p); await p.waitForTimeout(400);
  const { loop, h } = await p.evaluate(() => ({ loop: __slurp.S.loop, h: innerHeight }));
  let i = 0;
  for (let y = 0; y < loop; y += h * step) { await to(p, y); await p.screenshot({ path: `qa/out/${n}-${String(i++).padStart(2, '0')}.png` }); }
  console.log(n, 'loop', loop, 'shots', i, 'errors', [...new Set(p.errors)].slice(0, 6));
}));
await b.close();
