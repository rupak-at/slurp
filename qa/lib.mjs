import { chromium } from 'playwright-core';
export const URL = process.env.URL || 'http://localhost:4173/?qa';
export const launch = (angle = 'gl-egl') => chromium.launch({
  executablePath: '/usr/bin/chromium', headless: true,
  args: [`--use-angle=${angle}`, '--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars'],
});
export const VIEWS = {
  desktop: { width: 1440, height: 900 }, wide: { width: 2560, height: 1300 }, laptop: { width: 1180, height: 720 },
  tablet: { width: 820, height: 1180, touch: true }, phone: { width: 390, height: 844, touch: true },
  small: { width: 340, height: 640, touch: true }, land: { width: 844, height: 390, touch: true },
};
export async function open(browser, name, extra = {}) {
  const { touch, ...viewport } = VIEWS[name];
  const ctx = await browser.newContext({ viewport, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: touch ? 2 : 1, ...extra });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && page.errors.push(m.text()));
  page.on('pageerror', (e) => page.errors.push('PAGEERROR ' + e.message));
  await page.goto(URL);
  return page;
}
export const ready = (p) => p.waitForFunction(() => window.__slurp?.S.reveal >= 1, null, { timeout: 15000 });
export const to = async (p, y, wait = 700) => {
  await p.evaluate((y) => window.__slurp.lenis.scrollTo(y, { immediate: true, force: true }), y);
  await p.waitForTimeout(wait);
};
