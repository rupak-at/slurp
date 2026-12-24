// Hero, menu and footer at each stacked size, side by side; plus a self-test of the collision audit
import { launch, open, ready, to } from './lib.mjs';
const b = await launch();
await Promise.all(['tablet', 'small', 'phone', 'land'].map(async (n) => {
  const p = await open(b, n); await ready(p); await p.waitForTimeout(1500); await p.screenshot({ path: `qa/out/h-${n}-0.png` });
  await to(p, await p.evaluate(() => __slurp.S.slots.menu.y + 330), 1000); await p.screenshot({ path: `qa/out/h-${n}-1.png` });
  await to(p, await p.evaluate(() => __slurp.S.slots.foot.y1 - innerHeight * 0.6), 1000); await p.screenshot({ path: `qa/out/h-${n}-2.png` });
  await p.close();
}));
await b.close();
