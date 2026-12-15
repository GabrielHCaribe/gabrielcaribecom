/* Hustle Cup invite links. This is the part of the site with real app users, and it fails
   silently: if Apple can't read the Universal Links file, an invite link just opens Safari
   instead of the app, with no error anywhere. */
const { test, expect } = require('@playwright/test');

const AASA = '/.well-known/apple-app-site-association';
const APP_ID = '473AY75LMJ.com.hustlecup'; // team ID + bundle ID; must match the app in Xcode
const isLive = baseURL => !/localhost|127\.0\.0\.1/.test(baseURL);

test.describe('Universal Links file (lets invite links open the app)', () => {
  test('loads with no redirect and sends /hustlecup/join to the app', async ({ request }) => {
    const response = await request.get(AASA, { maxRedirects: 0 });
    expect(response.status(), 'Apple only accepts a direct 200: no redirect').toBe(200);

    const json = JSON.parse(await response.text()); // fails here if the file is not valid JSON
    const details = json.applinks.details;
    expect(details.flatMap(d => d.appIDs)).toContain(APP_ID);
    expect(details.flatMap(d => d.components.map(c => c['/']))).toContain('/hustlecup/join');
  });

  test('is served as JSON (live site only)', async ({ request, baseURL }) => {
    test.skip(!isLive(baseURL), 'the content type comes from vercel.json, so only the live site can show it');
    const response = await request.get(AASA, { maxRedirects: 0 });
    expect(response.headers()['content-type']).toContain('application/json');
  });
});

test.describe('invite page /hustlecup/join', () => {
  test('without a code shows the general invite', async ({ page }) => {
    await page.goto('/hustlecup/join');
    await expect(page.locator('h1')).toHaveText("You're invited to Hustle Cup");
    await expect(page.locator('#codeBox')).toBeHidden();
  });

  test('shows the friend code in capitals and who sent it', async ({ page }) => {
    await page.goto('/hustlecup/join?code=k7q2mx&from=Sam');
    await expect(page.locator('h1')).toHaveText('Sam invited you to Hustle Cup');
    await expect(page).toHaveTitle('Sam invited you to Hustle Cup');
    await expect(page.locator('#code')).toHaveText('K7Q2MX');
    await expect(page.locator('#step3')).toContainText('K7Q2MX');
  });

  test('ignores a code that is not 6 letters or digits', async ({ page }) => {
    await page.goto('/hustlecup/join?code=abc');
    await expect(page.locator('#codeBox')).toBeHidden();
  });

  test('treats the sender name as text, never as code', async ({ page }) => {
    let popup = false;
    page.on('dialog', dialog => { popup = true; dialog.dismiss(); });
    await page.goto('/hustlecup/join?code=K7Q2MX&from=' + encodeURIComponent('<img src=x onerror=alert(1)>'));
    await expect(page.locator('h1')).toContainText('invited you');
    await expect(page.locator('h1 img')).toHaveCount(0);
    expect(popup, 'a name in the link must not be able to run code on the page').toBe(false);
  });

  test('Copy code button copies the code', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/hustlecup/join?code=K7Q2MX');
    await page.locator('#copy').click();
    await expect(page.locator('#copy')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('K7Q2MX');
  });

  test('App Store button and Safari app banner point at the same app', async ({ page }) => {
    await page.goto('/hustlecup/join');
    const banner = await page.locator('meta[name="apple-itunes-app"]').getAttribute('content');
    const appStoreId = banner.match(/app-id=(\d+)/)[1];
    await expect(page.locator('a.store')).toHaveAttribute('href', new RegExp(`/id${appStoreId}$`));
  });
});

/* This test doesn't know which page is right, only that they can't both be. */
test('Hustle Cup page and invite page agree on whether the app is out', async ({ page }) => {
  await page.goto('/hustlecup');
  const saysComingSoon = /coming soon/i.test(await page.locator('main').innerText());
  await page.goto('/hustlecup/join');
  const linksToAppStore = (await page.locator('a[href*="apps.apple.com"]').count()) > 0;
  expect(saysComingSoon && linksToAppStore,
    '/hustlecup says "Coming soon to the App Store" but the invite page sends people to the App Store').toBe(false);
});
