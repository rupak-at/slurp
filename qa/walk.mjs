// Stand at every stop at every size: is the scene there, is the copy clear, is the counter right?
import { launch, open, ready, to, VIEWS } from './lib.mjs';
const b = await launch(), views = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(VIEWS), out = [];
const look = (id) => {
  const { S, noodle: { live, path: q }, stops } = __slurp, bad = [], st = stops.find((s) => s.id === id), sec = document.getElementById(id);
  const glyphs = [...sec.querySelectorAll('.stop-line')].flatMap((e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()]; });
  if (!st.group?.visible || st.pop.pop < 0.9) bad.push('scene missing');
  if (Math.min(...glyphs.map((r) => r.left)) < 0 || Math.max(...glyphs.map((r) => r.right)) > S.w) bad.push('copy off screen');
  // Noodle where it really is this frame, movement included
  let n = 0; for (let i = 0; i < q.N; i += 2) { const x = live[i * 3] * 100 + S.w / 2, y = -live[i * 3 + 1] * 100 - S.scroll, d = q.rad[i] * 100 - 1; if (d > 1 && glyphs.some((r) => x > r.left - d && x < r.right + d && y > r.top - d && y < r.bottom + d)) n++; }
  if (n) bad.push(`noodle over copy (${n})`);
  // Every vertex of every model, projected; big empty bounding boxes would cry wolf
  const cam = __slurp.camera, V = st.group.position.constructor; let hit = 0;
  st.group.traverse((m) => { if (!m.isMesh || hit) return; for (let o = m; o; o = o.parent) if (!o.visible) return; const a = m.geometry.attributes.position, v = new V(); for (let i = 0; i < a.count; i += 5) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).project(cam); const x = (v.x + 1) / 2 * S.w, y = (1 - v.y) / 2 * S.h; if (glyphs.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom)) { hit++; return; } } });
  if (hit) bad.push('model over copy');
  const h = sec.querySelector('h2'), r = h.getBoundingClientRect(); if (!h.matches('.sr') && (r.left < 0 || h.scrollWidth > h.clientWidth + 2 || r.right > S.w)) bad.push('headline too wide');
  // Ink, not line boxes: the tails of g, p and y must clear the caption by a tenth of a letter
  const pen = document.createElement('canvas').getContext('2d'), cs = getComputedStyle(h), size = parseFloat(cs.fontSize), w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT); pen.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  let tight = 9; if (!h.matches('.sr')) for (let t; (t = w.nextNode());) for (let i = 0; i < t.length; i++) {
    const g = document.createRange(); g.setStart(t, i); g.setEnd(t, i + 1); const q = g.getBoundingClientRect(), m = pen.measureText(t.data[i]), foot = q.top + m.fontBoundingBoxAscent + m.actualBoundingBoxDescent;
    for (const c of glyphs) if (c.left < q.right && c.right > q.left && c.top > q.top) tight = Math.min(tight, (c.top + c.height * 0.15 - foot) / size);
  }
  if (tight < 0.1) bad.push(`headline tail ${tight.toFixed(2)}em from caption`);
  return bad;
};
const run = async (v) => {
  const p = await open(b, v); await ready(p); const bad = [];
  const ids = await p.evaluate(() => __slurp.stops.map((s) => s.id)), order = await p.evaluate(() => [...document.querySelectorAll('main > section')].map((s) => s.id || s.className));
  for (const id of ids) {
    await to(p, await p.evaluate((id) => { const q = __slurp.S.slots['sec-' + id]; return Math.max(q.y, q.cy - innerHeight / 2); }, id), 60);
    // Entrances take as long as they take on a busy machine; wait for this one, then judge it
    await p.waitForFunction((id) => { const s = __slurp.stops.find((x) => x.id === id); const h = document.querySelector(`#${id} h2`), w = h.scrollWidth, still = w === window.__w; window.__w = w; return still && w <= h.clientWidth + 2 && s.group?.visible && Math.abs(s.pop.pop - 1) < 0.02 && Math.abs(s.pop.v) < 0.1; }, id, { timeout: 6000 }).catch(() => {});
    await p.waitForTimeout(120);
    const r = await p.evaluate(look, id), n = +(await p.textContent('.lapno')).replace(/\D/g, ''); if (n !== order.indexOf(id) + 1) r.push(`counter says ${n}, expected ${order.indexOf(id) + 1}`);
    if (r.length) bad.push(`${id}: ${r.join(', ')}`);
  }
  const er = [...new Set(p.errors.filter((e) => !/THREE.Clock|AudioContext was not allowed/.test(e)))]; if (er.length) bad.push('console: ' + er.slice(0, 3).join(' | '));
  out.push(`${bad.length ? 'FAIL' : 'PASS'}  ${v}: ${ids.length} scenes, ${order.length} stops ${bad.map((x) => '\n        ' + x).join('')}`); await p.close();
};
const queue = [...views]; await Promise.all([0, 1, 2, 3].map(async () => { while (queue.length) await run(queue.shift()); }));
await b.close(); console.log(out.sort().join('\n')); if (out.some((o) => o.startsWith('FAIL'))) process.exitCode = 1;
