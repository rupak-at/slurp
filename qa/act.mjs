// Interaction checks: assertions plus a picture of each state
import { launch, open, ready, to } from './lib.mjs';
import fs from 'node:fs'; fs.mkdirSync('qa/out', { recursive: true });
const b = await launch(); const res = [];
const ok = (n, c, d = '') => res.push(`${c ? 'PASS' : 'FAIL'}  ${n} ${d}`);
const slotY = (p, s, k = 0.5) => p.evaluate(([s, k]) => { const q = __slurp.S.slots[s]; return q.cy - innerHeight * k; }, [s, k]);
const shot = (p, n) => p.screenshot({ path: `qa/out/act-${n}.png` });
const jobs = {
  async intro() { const p = await open(b, 'desktop'); await p.waitForFunction(() => window.__slurp?.S.reveal > 0.45); await shot(p, 'intro'); await ready(p); await p.waitForTimeout(1500); await shot(p, 'hero'); await p.close(); },
  async grab() {
    const p = await open(b, 'desktop'); await ready(p); await to(p, await slotY(p, 'strandA'));
    const y = await p.evaluate(() => { const { S, noodle: { path: q } } = __slurp; let best = 0, d = 1e9; for (let i = 0; i < q.N; i++) { if (q.text[i] && Math.abs(q.rest[i * 3 + 1] * -100 - S.slots.strandA.cy) < 200) { const e = Math.abs(q.rest[i * 3]); if (e < d) { d = e; best = i; } } } return -q.rest[best * 3 + 1] * 100 - S.scroll; });
    await p.mouse.move(720, y); await p.waitForTimeout(250);
    ok('hover shows grab cursor', await p.evaluate(() => document.documentElement.classList.contains('can-grab')));
    await p.mouse.down(); await p.mouse.move(820, y + 230, { steps: 12 }); await p.waitForTimeout(500);
    const pull = await p.evaluate(() => Math.max(...__slurp.noodle.off.map(Math.abs)));
    ok('noodle follows the hand', pull > 1.8, pull.toFixed(2)); await shot(p, 'grab');
    const s0 = await p.evaluate(() => scrollY); await p.mouse.up(); await p.waitForTimeout(2600);
    ok('noodle settles after release', await p.evaluate(() => Math.max(...__slurp.noodle.off.map(Math.abs)) < 0.12), await p.evaluate(() => Math.max(...__slurp.noodle.off.map(Math.abs)).toFixed(3)));
    ok('grab does not scroll', s0 === await p.evaluate(() => scrollY));
    ok('hint reacts', !(await p.textContent('.hint')).includes('pull it'), await p.textContent('.hint')); await p.close();
  },
  async chef() {
    const p = await open(b, 'desktop'); await ready(p); await to(p, await slotY(p, 'chef')); await shot(p, 'chef');
    const box = await p.locator('.hold').boundingBox(); await p.mouse.move(box.x + 40, box.y + 30); await p.mouse.down(); await p.waitForTimeout(1500); await shot(p, 'slurp');
    ok('metres count up', +(await p.textContent('.metres b')) > 3, await p.textContent('.metres b'));
    const over = await p.evaluate(() => { const r = document.querySelector('.slurpword span').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; });
    ok('growing word stays on screen', over); await p.mouse.up(); await p.waitForTimeout(1300);
    ok('slurp stops on release', await p.evaluate(() => __slurp.S.power === 0));
    await p.locator('.hold').focus(); await p.keyboard.down(' '); await p.waitForTimeout(500);
    ok('keyboard can slurp', await p.evaluate(() => __slurp.S.power > 0.5)); await p.keyboard.up(' '); await p.close();
  },
  async menu() {
    const p = await open(b, 'desktop'); await ready(p); await to(p, await slotY(p, 'bowl'));
    for (const i of [1, 2, 3]) { await p.locator('.dish').nth(i).hover(); await p.waitForTimeout(900); await shot(p, 'menu' + i); ok('menu ' + i, await p.evaluate((i) => __slurp.S.bowl === i, i)); } await p.close();
  },
  async visit() {
    const p = await open(b, 'desktop'); await ready(p); await to(p, await slotY(p, 'stall')); await p.locator('.visit .cta').click(); await p.waitForTimeout(1200); await shot(p, 'ticket');
    ok('ticket appears', /\d+/.test(await p.textContent('.ticket b'))); 
    await p.locator('.links a').nth(1).click(); await p.waitForTimeout(1900);
    ok('nav scrolls to menu', await p.evaluate(() => Math.abs(document.getElementById('menu').getBoundingClientRect().top + 24) < 60 || Math.abs(document.getElementById('menu').getBoundingClientRect().top) < 60)); await p.close();
  },
  async seam() {
    const p = await open(b, 'desktop'); await ready(p); await to(p, 0);
    const loop = await p.evaluate(() => __slurp.S.loop), lim = await p.evaluate(() => __slurp.lenis.limit);
    ok('loop length equals scroll limit', Math.abs(loop - lim) < 1, `${loop} / ${lim}`);
    await to(p, loop - 500); await shot(p, 'seam');
    const gap = await p.evaluate(() => { let m = 0; const { noodle: { path: q } } = __slurp, a = (q.N - 1) * 3; m = Math.hypot(q.rest[a] - q.rest[0], q.rest[a + 1] - (q.rest[1] - q.L), q.rest[a + 2] - q.rest[2]); return m; });
    ok('noodle ends meet at the seam', gap < 0.12, gap.toFixed(3)); await p.mouse.move(700, 500);
    for (let i = 0; i < 8; i++) { await p.mouse.wheel(0, 140); await p.waitForTimeout(60); } await p.waitForTimeout(900);
    ok('wheel wraps forward', await p.evaluate(() => scrollY < 1500), 'y=' + await p.evaluate(() => scrollY)); ok('lap counter', (await p.textContent('.lapno')) === 'Bowl 2');
    for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, -140); await p.waitForTimeout(60); } await p.waitForTimeout(900);
    ok('wheel wraps backward', await p.evaluate(() => scrollY > __slurp.S.loop / 2), 'y=' + await p.evaluate(() => scrollY));
    await to(p, loop - 300); for (let i = 0; i < 14; i++) { await p.keyboard.press('ArrowDown'); await p.waitForTimeout(40); } await p.waitForTimeout(800);
    ok('keyboard wraps', await p.evaluate(() => scrollY < 1500), 'y=' + await p.evaluate(() => scrollY)); await p.close();
  },
};
jobs.touch = async () => {
  const p = await open(b, 'phone'); await ready(p); const c = await p.context().newCDPSession(p);
  const t = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const swipe = async (x, y0, y1) => { await t('touchStart', x, y0); for (let i = 1; i <= 10; i++) { await t('touchMove', x, y0 + ((y1 - y0) * i) / 10); await p.waitForTimeout(16); } await t('touchEnd'); await p.waitForTimeout(900); };
  await swipe(60, 700, 300); const y1 = await p.evaluate(() => scrollY); ok('touch swipe scrolls', y1 > 250, 'y=' + y1);
  await to(p, 0); await swipe(60, 300, 700); ok('touch swipe up wraps to the end', await p.evaluate(() => scrollY > __slurp.S.loop / 2), 'y=' + await p.evaluate(() => scrollY));
  await to(p, await slotY(p, 'strandA')); const s0 = await p.evaluate(() => scrollY);
  const y = await p.evaluate(() => { const { S, noodle: { path: q } } = __slurp; let b = 0, d = 1e9; for (let i = 0; i < q.N; i++) if (q.text[i] && Math.abs(q.rest[i * 3 + 1] * -100 - S.slots.strandA.cy) < 150 && Math.abs(q.rest[i * 3]) < d) { d = Math.abs(q.rest[i * 3]); b = i; } return -q.rest[b * 3 + 1] * 100 - S.scroll; });
  await t('touchStart', 195, y); for (let i = 1; i <= 10; i++) { await t('touchMove', 195 + i * 4, y + i * 14); await p.waitForTimeout(16); } await p.waitForTimeout(350); await shot(p, 'touchgrab');
  const pull = await p.evaluate(() => Math.max(...__slurp.noodle.off.map(Math.abs))); ok('finger pulls the noodle', pull > 0.9, pull.toFixed(2));
  await t('touchEnd'); await p.waitForTimeout(500); ok('pulling does not scroll the page', Math.abs(await p.evaluate(() => scrollY) - s0) < 3);
  await to(p, await slotY(p, 'cat', 0.45)); const h = await p.locator('.hold').boundingBox(); await t('touchStart', h.x + 50, h.y + 25); await p.waitForTimeout(1000);
  ok('touch hold slurps', await p.evaluate(() => __slurp.S.power > 0.7)); await shot(p, 'touchslurp'); await t('touchEnd'); await p.close();
};
const pick = process.argv.slice(2);
await Promise.all(Object.entries(jobs).filter(([k]) => !pick.length || pick.includes(k)).map(([k, f]) => f().catch((e) => res.push(`FAIL  ${k} threw ${e.message.split('\n')[0]}`))));
await b.close(); console.log(res.join('\n')); if (res.some((r) => r.startsWith('FAIL'))) process.exitCode = 1;
