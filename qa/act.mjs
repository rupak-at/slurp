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
    await p.locator('.links a').nth(1).click(); await p.waitForTimeout(3900);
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
    ok('wheel wraps forward', await p.evaluate(() => scrollY < 1500), 'y=' + await p.evaluate(() => scrollY)); { const t = await p.textContent('.lapno'), k = await p.evaluate(() => document.querySelectorAll('main > section').length); ok('stop count carries on into the next lap', +t.replace(/\D/g, '') > k, t); ok('second lap changes colours', await p.evaluate(() => getComputedStyle(document.getElementById('laundry')).backgroundColor) === 'rgb(255, 179, 199)'); }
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
jobs.touchscroll = async () => { // a swipe that starts on the noodle must scroll; a sideways pull must grab
  const p = await open(b, 'phone'); await ready(p); const c = await p.context().newCDPSession(p);
  const t = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const at = () => p.evaluate(() => { const { S, noodle: { live, path: q } } = __slurp, a = q.acts.laundry; let o = a.i0 * 3, d = 1e9; for (let i = a.i0; i <= a.i1; i++) if (Math.abs(live[i * 3]) < d) { d = Math.abs(live[i * 3]); o = i * 3; } return -live[o + 1] * 100 - S.scroll; });
  await to(p, await slotY(p, 'st-laundry')); let y = await at(); const s0 = await p.evaluate(() => scrollY);
  await t('touchStart', 195, y); for (let i = 1; i <= 10; i++) { await t('touchMove', 195, y - i * 26); await p.waitForTimeout(16); } await t('touchEnd'); await p.waitForTimeout(700);
  ok('swipe across the noodle still scrolls', await p.evaluate(() => scrollY) - s0 > 150, 'moved ' + (await p.evaluate(() => scrollY) - s0));
  await to(p, await slotY(p, 'st-laundry')); y = await at(); await t('touchStart', 195, y); for (let i = 1; i <= 10; i++) { await t('touchMove', 195 + i * 9, y + i * 4); await p.waitForTimeout(16); } await p.waitForTimeout(250);
  ok('sideways pull grabs it', await p.evaluate(() => __slurp.S.grabbing)); await shot(p, 'touchpull'); await t('touchEnd'); await p.close();
};
jobs.sound = async () => {
  const p = await open(b, 'desktop'); await ready(p); const { ids } = await p.evaluate(() => __slurp.sound.state());
  const heard = (ms = 450) => p.evaluate(async (ms) => { let m = 0; const e = performance.now() + ms; while (performance.now() < e) { m = Math.max(m, __slurp.sound.peak()); await new Promise((r) => setTimeout(r, 12)); } return m; }, ms);
  const label = () => p.textContent('.snd');
  ok('waits for the first touch', await heard(200) === 0 && await label() === 'Tap for sound', await label());
  await p.mouse.wheel(0, 300); await p.waitForTimeout(300); ok('scrolling alone does not count', await label() === 'Tap for sound', await label());
  await p.mouse.click(720, 500); const on = await heard(900); ok('any click starts the sound', on > 0.01 && await label() === 'Sound on', on.toFixed(3));
  // Pokes, one after another, over the radio
  const stops = await p.evaluate(() => __slurp.stops.map((s) => s.id)); ok('every stop has a voice', stops.every((s) => ids.includes(s)), `${ids.length}/${stops.length}`);
  let loud = 0; const mute = [];
  for (const id of stops) { await p.evaluate((i) => __slurp.sound.poke(i), id); const v = await heard(380); loud = Math.max(loud, v); if (v < 0.03) mute.push(id + v.toFixed(3)); }
  ok('all stops audible', !mute.length, mute.join(' ')); ok('nothing clips', loud < 0.99, loud.toFixed(2));
  await to(p, await slotY(p, 'strandA')); await p.waitForTimeout(900); await p.evaluate(() => { const o = __slurp.sound.brush; window.__n = []; __slurp.sound.brush = (x, s) => { window.__n.push(x); o(x, s); }; });
  const y = await p.evaluate(() => innerHeight / 2); for (let i = 0; i < 14; i++) { await p.mouse.move(150 + i * 85, y + (i % 2 ? 170 : -170), { steps: 5 }); }
  const n = await p.evaluate(() => window.__n); ok('strumming the noodle plays it', n.length > 5, `${n.length} notes, pitch ${Math.min(...n).toFixed(2)}..${Math.max(...n).toFixed(2)}`);
  await to(p, await slotY(p, 'cat')); const c = await p.evaluate(() => { const q = __slurp.S.slots.cat; return { x: q.cx, y: q.y + q.h * 0.33 - scrollY }; }); await p.mouse.move(c.x, c.y); await p.waitForTimeout(900);
  ok('stroking the chef makes it purr', await p.evaluate(() => __slurp.S.pet > 0.7 && __slurp.S.petting === 'cat')); await shot(p, 'pet');
  await p.mouse.click(c.x, c.y); await p.waitForTimeout(60); ok('poking the chef gets a bite', await p.evaluate(() => __slurp.S.bite > 0.3));
  await p.locator('.snd').click(); await p.waitForTimeout(2600); const off = await heard(200); ok('sound switches off', off < 0.01 && await label() === 'Sound off', off.toFixed(4));
  await p.reload(); await ready(p); await p.mouse.click(720, 500); await p.waitForTimeout(400); ok('mute is remembered', await heard(300) < 0.001 && await label() === 'Sound off', await label());
  await p.locator('.snd').click(); const back = await heard(700); ok('and can be undone', back > 0.01 && await label() === 'Sound on', back.toFixed(3)); await p.close();
};
jobs.soundways = async () => { // the other ways in: the button itself, a key, a finger
  const label = (p) => p.textContent('.snd');
  let p = await open(b, 'desktop'); await ready(p); await p.locator('.snd').click(); await p.waitForTimeout(400); ok('the button starts it, not mutes it', await label(p) === 'Sound on', await label(p)); await p.close();
  p = await open(b, 'desktop'); await ready(p); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(400); ok('a key starts it', await label(p) === 'Sound on', await label(p)); await p.close();
  p = await open(b, 'phone'); await ready(p); await p.touchscreen.tap(195, 500); await p.waitForTimeout(400); ok('a tap starts it on a phone', await label(p) === 'Sound on', await label(p)); await p.close();
};
jobs.birds = async () => { // grabbing the wire scares the birds
  const p = await open(b, 'desktop'); await ready(p); await to(p, await slotY(p, 'st-wires'), 1500);
  const pt = await p.evaluate(() => { const { S, noodle: { live, path: q } } = __slurp, a = q.acts.wires; let o = 0, d = 1e9; for (let i = a.i0; i <= a.i1; i++) if (Math.abs(live[i * 3] + 0.6) < d) { d = Math.abs(live[i * 3] + 0.6); o = i * 3; } return { x: live[o] * 100 + S.w / 2, y: -live[o + 1] * 100 - S.scroll }; });
  await p.mouse.move(pt.x, pt.y); await p.mouse.down(); await p.mouse.move(pt.x, pt.y + 110, { steps: 8 }); await p.waitForTimeout(900); await shot(p, 'birds'); ok('birds: noodle grabbed', await p.evaluate(() => __slurp.S.grabbing)); await p.mouse.up();
  await to(p, await slotY(p, 'st-hat'), 1200); const box = await p.locator('#hat .stop-stage').boundingBox(); await p.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.6); await p.waitForTimeout(80); ok('tapping a scene pokes it', await p.evaluate(() => __slurp.S.acts.hat.kick > 0.3)); await p.close();
};
const pick = process.argv.slice(2);
// Three pages at a time: more than that and the GPU, not the site, decides the result
const queue = Object.entries(jobs).filter(([k]) => !pick.length || pick.includes(k)).sort(([a]) => (a === 'sound' ? -1 : 0));
await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const [k, f] = queue.shift(); await f().catch((e) => res.push(`FAIL  ${k} threw ${e.message.split('\n')[0]}`)); } }));
await b.close(); console.log(res.join('\n')); if (res.some((r) => r.startsWith('FAIL'))) process.exitCode = 1;
