// Layout audit at every size + environment variants. node qa/matrix.mjs [views]
import { launch, open, ready, to, VIEWS } from './lib.mjs';
const b = await launch(); const out = [];
const audit = () => {
  const still = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '[data-rise],[data-rise]>*{transform:none!important}' })); // where copy ends up, not where it slides in from
  const bad = [], W = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > W) bad.push(`h-scroll ${document.documentElement.scrollWidth}>${W}`);
  const els = [...document.querySelectorAll('main h2,main h3,main p,main dd,main dt,main button,main footer a,.pill')].filter((e) => !e.closest('.lap,.sr') && !e.matches('.sr,.word'));
  for (const e of els) { const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > W + 1)) bad.push(`off-screen ${e.className || e.tagName}:"${e.textContent.slice(0, 18)}" ${r.left | 0}..${r.right | 0}`); }
  for (const e of document.querySelectorAll('button:not(.lap *),.pill,main a')) { const r = e.getBoundingClientRect(); if (r.width && (r.height < 24 || r.width < 24)) bad.push(`tiny target ${e.textContent.slice(0, 16)} ${r.width | 0}x${r.height | 0}`); }
  const small = els.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 14).length; if (small) bad.push(small + ' texts <14px');
  // text blocks must not collide with each other
  const t = [...document.querySelectorAll('main h2:not(.sr),main h3,main p:not(.word),main dl,main .queue,main .chef-ui,main footer')].filter((e) => !e.closest('.lap,.queue,.chef-ui') || e.matches('.queue,.chef-ui')).filter((e) => !e.closest('footer') || e.matches('footer')).map((e) => [e, e.getBoundingClientRect()]);
  for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { const [a, r] = t[i], [c, q] = t[j]; if (a.contains(c) || c.contains(a)) continue; const ox = Math.min(r.right, q.right) - Math.max(r.left, q.left), oy = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); if (ox > 4 && oy > 6) bad.push(`overlap "${a.textContent.slice(0, 14)}" x "${c.textContent.slice(0, 14)}" ${oy | 0}px`); }
  // 3D over reading text: noodle samples and model boxes against real glyph boxes
  { const { S, noodle: { path: q } } = __slurp, sy = scrollY;
    const txt = [...document.querySelectorAll('.lead,.hero-hours,.big,.tops h3,.tops p,.dish-name,.dish-line,.dish-price,.note,.visit dd,.visit dt,.visit footer p,.visit footer a,.metres,.stop-line')].filter((e) => !e.closest('.lap')).map((e) => { const g = document.createRange(); g.selectNodeContents(e); return [e, [...g.getClientRects()]]; });
    const model = { onsen: [0.47, 0.42], bowl: [0.4, 0.36], cat: [0.3, 0.46], stall: [0.46, 0.4] };
    for (const [e, rs] of txt) { let n = 0;
      for (const r of rs) for (let i = 0; i < q.N; i += 3) { const x = q.rest[i * 3] * 100 + S.w / 2, y = -q.rest[i * 3 + 1] * 100 - sy, d = q.rad[i] * 100 - 2; if (q.rad[i] > 0.02 && x > r.left - d && x < r.right + d && y > r.top - d && y < r.bottom + d) n++; }
      if (n) bad.push(`noodle over "${e.textContent.slice(0, 18)}" (${n})`);
      for (const [k, [fx, fy]] of Object.entries(model)) { const s = S.slots[k]; if (rs.some((r) => r.right > s.cx - s.w * fx && r.left < s.cx + s.w * fx && r.bottom + sy > s.cy - s.h * fy && r.top + sy < s.cy + s.h * fy)) bad.push(`${k} over "${e.textContent.slice(0, 18)}"`); } } }
  const { S, lenis } = __slurp; if (Math.abs(S.loop - lenis.limit) > 1) bad.push(`seam ${S.loop} vs ${lenis.limit}`);
  { const cv = document.querySelector('canvas'); if (Math.abs(S.h - cv.clientHeight) > 1 || Math.abs(S.w - cv.clientWidth) > 1) bad.push(`3D is stretched: measured ${S.w}x${S.h}, canvas ${cv.clientWidth}x${cv.clientHeight}`); }
  still.remove(); return bad;
};
const views = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(VIEWS);
await Promise.all([
  ...views.map(async (n) => { const p = await open(b, n); await ready(p); await p.waitForTimeout(1200); const r = await p.evaluate(audit); out.push(`${r.length ? 'FAIL' : 'PASS'}  ${n} ${r.join('\n        ')}`); const er = p.errors.filter((e) => !/THREE.Clock|AudioContext was not allowed/.test(e)); if (er.length) out.push(`FAIL  ${n} console: ${[...new Set(er)].slice(0, 4).join(' | ')}`); await p.close(); }),
  (async () => { const p = await open(b, 'desktop', { reducedMotion: 'reduce' }); await ready(p); await p.waitForTimeout(500); await p.screenshot({ path: 'qa/out/env-reduced.png' }); const hidden = await p.evaluate(() => [...document.querySelectorAll('main h2,main p')].filter((e) => getComputedStyle(e).visibility === 'hidden').length); out.push(`${hidden ? 'FAIL' : 'PASS'}  reduced motion shows all copy at once`); await p.close(); })(),
  (async () => { const c = await b.newContext({ viewport: { width: 1280, height: 800 } }); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }); await p.goto(process.env.URL || 'http://localhost:4173/?qa'); await p.waitForTimeout(3000); await p.screenshot({ path: 'qa/out/env-nogl.png' }); out.push(`${errs.length ? 'FAIL' : 'PASS'}  no WebGL fallback ${errs}`); await c.close(); })(),
  // Slow machine: the canvas gets its size long after the page has measured itself
  (async () => {
    const p = await open(b, 'desktop', {}, () => { const d = Object.getOwnPropertyDescriptor(Element.prototype, 'clientHeight'), late = performance.now() + 2500; Object.defineProperty(HTMLCanvasElement.prototype, 'clientHeight', { get() { return performance.now() < late ? 150 : d.get.call(this); } }); });
    await ready(p); await p.waitForTimeout(1500); const r = await p.evaluate(audit); out.push(`${r.length ? 'FAIL' : 'PASS'}  canvas sized late ${r.join(' ; ')}`); await p.close();
  })(),
  (async () => { const p = await open(b, 'desktop'); await ready(p); await to(p, 3000); for (const [width, height] of [[820, 1000], [390, 844], [1300, 800]]) { const v = await p.evaluate(() => __slurp.S.version); await p.setViewportSize({ width, height }); await p.waitForFunction((v) => __slurp.S.version > v, v); await p.waitForTimeout(700); const r = await p.evaluate(audit); out.push(`${r.length ? 'FAIL' : 'PASS'}  live resize to ${width} ${r.join(' ; ')}`); } await p.screenshot({ path: 'qa/out/env-resize.png' }); await p.close(); })(),
]);
await b.close(); console.log(out.sort().join('\n')); if (out.some((o) => o.startsWith('FAIL'))) process.exitCode = 1;
