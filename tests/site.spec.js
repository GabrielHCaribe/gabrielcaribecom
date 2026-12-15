/* Whole-site health: every page loads cleanly, links work, the mode toggle works,
   phones don't scroll sideways, and no page makes a visitor download a huge file. */
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { ROOT, publicPages, fileForUrl, watchForErrors } = require('./helpers');

/* Size limits are a choice, not a rule: change them if you disagree. 1 MB is already a
   large photo on the web; a phone on mobile data feels a 10 MB video. */
const MAX_IMAGE_BYTES = 1 * 1024 * 1024;
const MAX_VIDEO_BYTES = 10 * 1024 * 1024;
const mb = bytes => (bytes / 1024 / 1024).toFixed(1) + ' MB';

for (const { url } of publicPages()) {
  test.describe(url, () => {
    test('loads with no errors and no broken images', async ({ page, baseURL }) => {
      const errors = watchForErrors(page, baseURL);
      const response = await page.goto(url);
      expect(response.status()).toBe(200);

      const origin = new URL(baseURL).origin;
      const broken = await page.evaluate(origin => [...document.images]
        .filter(img => img.src.startsWith(origin) && img.complete && img.naturalWidth === 0)
        .map(img => img.getAttribute('src')), origin);
      expect(broken, 'images that failed to load').toEqual([]);
      expect(errors).toEqual([]);
    });

    test('images and videos are a reasonable size', async ({ page, baseURL }) => {
      await page.goto(url);
      const origin = new URL(baseURL).origin;
      const media = await page.evaluate(() => [
        ...[...document.images].map(el => ({ kind: 'image', src: el.currentSrc || el.src })),
        ...[...document.querySelectorAll('video[src], video source[src]')].map(el => ({ kind: 'video', src: el.src })),
      ]);

      const tooBig = [];
      for (const { kind, src } of media) {
        if (!src.startsWith(origin)) continue;
        const file = path.join(ROOT, decodeURIComponent(new URL(src).pathname));
        if (!fs.existsSync(file)) continue; // a missing file is the other test's job
        const size = fs.statSync(file).size;
        const limit = kind === 'image' ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
        if (size > limit) tooBig.push(`${path.relative(ROOT, file)} is ${mb(size)} (${kind} limit ${mb(limit)})`);
      }
      expect(tooBig).toEqual([]);
    });
  });
}

test('every internal link on every page works', async ({ page, request, baseURL }) => {
  const origin = new URL(baseURL).origin;
  const linkedFrom = new Map();
  for (const { url } of publicPages()) {
    await page.goto(url);
    for (const href of await page.locator('a[href]').evaluateAll(links => links.map(a => a.href))) {
      const target = href.split('#')[0];
      if (target.startsWith(origin) && !linkedFrom.has(target)) linkedFrom.set(target, url);
    }
  }
  /* Links to other sites are left out on purpose: LinkedIn, X and others block automated
     requests, so checking them would fail at random. */
  const broken = [];
  for (const [target, from] of linkedFrom) {
    const where = `${new URL(target).pathname} (linked from ${from})`;
    const status = (await request.get(target)).status();
    if (status >= 400) broken.push(`${status}: ${where}`);
    /* On Windows the local server ignores capitals, so also check for the exact file Vercel needs. */
    else if (!fileForUrl(new URL(target).pathname)) broken.push(`capitals don't match any file, so the live site would 404: ${where}`);
  }
  expect(broken).toEqual([]);
});

test('Dark/Fun toggle works by button and F key, and is remembered on the next page', async ({ page }) => {
  await page.goto('/');
  const html = page.locator('html');
  const toggle = page.locator('.mode-toggle');
  await expect(html).toHaveAttribute('data-mode', 'dark');

  await toggle.click();
  await expect(html).toHaveAttribute('data-mode', 'fun');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');

  await page.keyboard.press('f');
  await expect(html).toHaveAttribute('data-mode', 'dark');

  await page.keyboard.press('Control+f'); // a shortcut, not a request to switch modes
  await expect(html).toHaveAttribute('data-mode', 'dark');

  await page.keyboard.press('f');
  await page.goto('/projects');
  await expect(html).toHaveAttribute('data-mode', 'fun');
});

test.describe('on a phone-sized screen', () => {
  test.use({ viewport: { width: 375, height: 740 } });

  for (const { url } of publicPages()) {
    test(`${url} does not scroll sideways`, async ({ page }) => {
      await page.goto(url);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, 'pixels of content wider than the screen').toBeLessThanOrEqual(0);
    });
  }
});
