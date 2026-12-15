// @ts-check
const { defineConfig } = require('@playwright/test');

/* By default the tests start a local copy of the site from the folder above this one.
   Set BASE_URL to test somewhere else, e.g. the live site:  npm run test:live */
const BASE_URL = process.env.BASE_URL || 'http://localhost:4321';

module.exports = defineConfig({
  testDir: '.',
  testMatch: '*.spec.js',
  fullyParallel: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'off', // run with --trace on to record a step-by-step replay of a failing test
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],

  /* `serve` handles clean URLs (/about for about.html) the same way Vercel does. */
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'npx serve .. --listen 4321 --no-clipboard',
        url: 'http://localhost:4321',
        reuseExistingServer: true,
        timeout: 60_000,
      },
});
