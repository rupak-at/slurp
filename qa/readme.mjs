// Pictures for the README, into docs/. Needs ffmpeg. node qa/readme.mjs
import { launch, open, ready, to } from './lib.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'slurp-')), ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
fs.mkdirSync('docs', { recursive: true });
const b = await launch();
const page = async (view, extra) => { const p = await open(b, view, extra); await ready(p); await p.locator('.snd').click(); await p.mouse.move(2, 400); await p.waitForTimeout(900); return p; };
const at = (p, id) => p.evaluate((id) => { const S = __slurp.S, q = S.slots['sec-' + id] || S.slots[id]; return Math.max(q.y, Math.min(q.y + 40, q.cy - innerHeight / 2)); }, id);
const snap = async (p, id, wait = 1500) => { if (id !== 'hero') await to(p, await at(p, id), wait); const f = `${tmp}/${p.viewportSize().width}-${id}.png`; await p.screenshot({ path: f }); return f; };
const grid = (files, cols, w, out) => { const n = files.length; ff(...files.flatMap((f) => ['-i', f]), '-filter_complex', files.map((_, i) => `[${i}]scale=${w}:-2:flags=lanczos[s${i}]`).join(';') + ';' + files.map((_, i) => `[s${i}]`).join('') + `xstack=inputs=${n}:layout=${files.map((_, i) => `${Array(i % cols).fill('w0').join('+') || 0}_${Array(Math.floor(i / cols)).fill('h0').join('+') || 0}`).join('|')}`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '88', out); };

const d = await page('desktop');
ff('-i', await snap(d, 'hero'), '-c:v', 'libwebp', '-quality', '90', 'docs/hero.webp');
const some = []; for (const id of ['laundry', 'coaster', 'planet', 'menu', 'hammock', 'city', 'hypno', 'wires', 'lasso']) some.push(await snap(d, id));
grid(some, 3, 620, 'docs/stops.webp');
await to(d, await at(d, 'chef') + 60, 900); const btn = await d.getByRole('button', { name: /hold to slurp/i }).boundingBox();
await d.mouse.move(btn.x + 40, btn.y + 20); await d.mouse.down(); await d.waitForTimeout(1500); await d.screenshot({ path: `${tmp}/chef.png` }); await d.mouse.up(); await d.close();
ff('-i', `${tmp}/chef.png`, '-vf', 'scale=1200:-2:flags=lanczos', '-c:v', 'libwebp', '-quality', '88', 'docs/slurp.webp');
const m = await page('phone'), small = []; for (const id of ['hero', 'phone', 'loch', 'tree', 'helter']) small.push(await snap(m, id)); await m.close();
grid(small, 5, 300, 'docs/phone.webp');

// The loop, filmed: a steady scroll through four stops
const v = await page('desktop'), cdp = await v.context().newCDPSession(v), from = await at(v, 'laundry'), dest = await at(v, 'coaster'), frames = [];
await to(v, from, 1500);
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => { const f = `${tmp}/f${String(frames.length).padStart(4, '0')}.jpg`; fs.writeFileSync(f, Buffer.from(data, 'base64')); frames.push([f, metadata.timestamp]); cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); });
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 960, maxHeight: 600 });
await v.evaluate(([y]) => __slurp.lenis.scrollTo(y, { duration: 9, easing: (t) => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, force: true }), [dest]); await v.waitForTimeout(9800);
await cdp.send('Page.stopScreencast'); await v.waitForTimeout(300);
fs.writeFileSync(`${tmp}/list.txt`, frames.map(([f, t], i) => `file '${f}'\nduration ${((frames[i + 1]?.[1] ?? t + 0.05) - t).toFixed(4)}`).join('\n'));
ff('-f', 'concat', '-safe', '0', '-i', `${tmp}/list.txt`, '-vf', 'fps=14,scale=640:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', 'docs/scroll.gif');
await b.close(); fs.rmSync(tmp, { recursive: true });
console.log(frames.length, 'frames filmed'); for (const f of fs.readdirSync('docs')) console.log(f, (fs.statSync('docs/' + f).size / 1024 | 0) + ' KB');
