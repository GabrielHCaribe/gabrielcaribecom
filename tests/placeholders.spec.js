/* Text left over from the template ("Your Name", "Placeholder description") is easy to miss
   by eye, because most of it is not in the page body: it is in the browser tab, in Google's
   results and in the preview card when someone pastes your link into a chat. */
const { test, expect } = require('@playwright/test');
const { allPages, isTemplate, publicPages } = require('./helpers');

/* "Your Name" is matched with its capitals only: a privacy policy can say "your name" and mean it. */
const PLACEHOLDERS = [/Your Name/, /placeholder|lorem ipsum|EDIT ME|Image 16:(9|10)/i];

/** The placeholder in `line` with some text around it, or null. */
function findPlaceholder(line) {
  for (const pattern of PLACEHOLDERS) {
    const match = pattern.exec(line);
    if (match) return line.slice(Math.max(0, match.index - 40), match.index + match[0].length + 40).trim();
  }
  return null;
}

for (const { url } of publicPages()) {
  test(`no placeholder text on ${url}`, async ({ page }) => {
    await page.goto(url);
    const places = await page.evaluate(() => {
      const meta = selector => document.querySelector(selector)?.getAttribute('content') || '';
      return {
        'browser tab title': document.title,
        'search result description': meta('meta[name="description"]'),
        'link preview title': meta('meta[property="og:title"]'),
        'link preview description': meta('meta[property="og:description"]'),
        'visible text': document.body.innerText,
      };
    });

    const found = Object.entries(places).flatMap(([where, text]) =>
      text.split('\n').map(findPlaceholder).filter(Boolean).map(snippet => `${where}: "${snippet}"`));
    expect(found, `placeholder text on ${url}`).toEqual([]);
  });
}

/* The templates have to stay in the repo, so they are also on the live site. Fine, as long as
   search engines are told to leave them out. */
for (const { url } of allPages().filter(isTemplate)) {
  test(`template ${url} is hidden from search engines`, async ({ page }) => {
    await page.goto(url);
    await expect(page.locator('meta[name="robots"]'),
      'add <meta name="robots" content="noindex"> to the template').toHaveAttribute('content', /noindex/);
  });
}
