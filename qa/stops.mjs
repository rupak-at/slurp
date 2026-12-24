// One picture per stop, plus contact sheets. node qa/stops.mjs <view> [ids...]
import { launch, open, ready, to } from './lib.mjs';
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const [view = 'desktop', ...only] = process.argv.slice(2), dir = `qa/out/stops-${view}`;
fs.mkdirSync(dir, { recursive: true });
const b = await launch(), night = !!process.env.LAP2; // LAP2=1 shows the second lap's colours
const probe = await open(b, view); await ready(probe);
const ids = await probe.evaluate(() => Object.keys(__slurp.S.slots).filter((k) => k.startsWith('sec-') || ['manifesto', 'toppings', 'menu', 'chef', 'visit'].includes(k)).map((k) => k.replace('sec-', '')));
const todo = ids.filter((i) => !only.length || only.includes(i)), errs = new Set(), lanes = 3;
console.log(view, 'samples', await probe.evaluate(() => __slurp.noodle.path.N), 'loop', await probe.evaluate(() => __slurp.S.loop)); await probe.close();
await Promise.all(Array.from({ length: lanes }, async (_, l) => {
  const p = await open(b, view); await ready(p); if (night) await p.evaluate(() => document.querySelectorAll('main > section').forEach((e) => e.classList.add('lap-b')));
  for (let i = l; i < todo.length; i += lanes) {
    const y = await p.evaluate((id) => { const q = __slurp.S.slots['sec-' + id] || __slurp.S.slots[id]; return Math.max(q.y, Math.min(q.y + 50, q.cy - innerHeight / 2)); }, todo[i]);
    await to(p, y, 1500); await p.screenshot({ path: `${dir}/${String(ids.indexOf(todo[i])).padStart(2, '0')}-${todo[i]}.png` });
  }
  p.errors.forEach((e) => errs.add(e)); await p.close();
}));
await b.close(); console.log([...errs].slice(0, 6).join('\n'));
const [w, t] = { phone: [330, '6x2'], small: [300, '6x1'], land: [800, '2x3'], tablet: [480, '4x1'] }[view] || [960, '2x3'];
const n = t.split('x').reduce((a, c) => a * c);
const files = todo.map((id) => `${dir}/${String(ids.indexOf(id)).padStart(2, '0')}-${id}.png`);
for (let i = 0; i * n < files.length; i++) {
  const f = files.slice(i * n, i * n + n), c = +t.split('x')[0];
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...f.flatMap((x) => ['-i', x]), '-filter_complex', f.map((_, j) => `[${j}]scale=${w}:-1[s${j}]`).join(';') + ';' + f.map((_, j) => `[s${j}]`).join('') + (f.length > 1 ? `xstack=inputs=${f.length}:fill=white:layout=${f.map((_, j) => `${Array(j % c).fill('w0').join('+') || 0}_${Array(Math.floor(j / c)).fill('h0').join('+') || 0}`).join('|')}` : 'null'), '-frames:v', '1', `qa/out/s-${view}${night ? '-lap2' : ''}-${i}.png`]);
}
