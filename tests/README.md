# Tests for gabrielcaribe.com

Automated checks that open the site in a real browser (Chromium, through
[Playwright](https://playwright.dev)) and confirm it works, so you don't have to
click through every page yourself after each change.

This folder has its own `package.json`, so the website itself still has no
dependencies, and `.vercelignore` keeps the folder out of deployments.

## One-time setup (Windows)

1. Install [Git for Windows](https://git-scm.com/download/win) and
   [Node.js](https://nodejs.org) version 20 or newer (the LTS installer).
   Check with `node --version` in a new terminal.
2. Open PowerShell (or the terminal in VS Code) in the repository folder, then run:

```powershell
cd tests
npm install
npx playwright install chromium
```

If PowerShell says *"running scripts is disabled on this system"*, either use
Command Prompt instead, or allow scripts for your user once with:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

The commands are the same on macOS and Linux.

## Running them

All commands are run from inside `tests/`.

| Command | What it does |
| --- | --- |
| `npm test` | Starts a local copy of the site and runs every test against it |
| `npm run test:live` | Runs every test against the live site, gabrielcaribe.com |
| `npx playwright test --ui` | Opens a window where you can run tests one by one and watch each step |
| `npx playwright test hustlecup.spec.js` | Runs one file |
| `npx playwright test -g "Copy code"` | Runs the tests whose name contains that text |
| `npx playwright test --headed` | Shows the browser while the tests run |
| `npm run report` | Opens a report of the last run in your browser |

When a test fails, read its message first: each one says what it expected and
what it found. Then decide which is wrong, the site or the test. A test is code
too, and can be wrong.

**Capital letters.** Windows ignores capitals in file names, but Vercel doesn't: on
your PC, `/projects/drone` opens `Drone.html`, while the live site answers it with a
404. So the tests check that links, slugs and images match their files' capitals
exactly. A failure that mentions capitals is a real bug, even though the page
opens fine on your PC.

## What each file checks

- **`content.spec.js`**: `content.js` agrees with the pages. Every project and post has
  its `.html` file and image (capitals included), its page loads, the title is right, the cards on the
  home page, `/projects` and `/blog` match `content.js`, and unpublished posts redirect
  to `/blog`. The tests read `content.js` themselves, so adding a project needs no
  change here.
- **`placeholders.spec.js`**: no template text ("Your Name", "Placeholder…", "EDIT ME")
  on any public page. It checks the browser tab title, the description Google shows,
  and the link-preview text, not just what is visible on the page. The templates must
  carry `noindex`.
- **`hustlecup.spec.js`**: the Universal Links file is valid and sends `/hustlecup/join`
  to the app. The invite page shows the code in capitals, rejects bad codes, treats the
  sender's name as text and never as code, and the copy button works. The content type
  of the Universal Links file can only be checked on the live site (`npm run test:live`).
- **`site.spec.js`**: every page loads with no JavaScript errors or broken images, no
  internal link is broken or has capitals that don't match its file, the Dark/Fun toggle works (button, F key, remembered on the
  next page), nothing scrolls sideways on a phone, and images stay under 1 MB and videos
  under 10 MB.

Left out on purpose:
- Links to other sites, because LinkedIn and X block automated requests, so those
  checks would fail at random.
- Failures of files on other sites, such as the GitHub icon from jsdelivr, for the
  same reason.
- The look of the animated background, because a pixel-by-pixel comparison of an
  animation is flaky and would catch nothing important.

## Status

Every test passes. (The live-only check is skipped in a local run.) So a red test means
something changed since then: read its message before anything else.

The first run, on December 15, 2026, found 16 real problems, all since fixed:

- "Your Name" in tab titles and footers.
- Placeholder search descriptions.
- Three unfinished project pages anyone could open.
- Templates visible to Google.
- A broken link to `/projects/project-one`.
- `/hustlecup` saying "Coming soon" while the invite page linked to the App Store.
- Images of 1 to 4 MB, and a 37 MB video.

**Making a page from a template?** Delete its `<meta name="robots" content="noindex">`
line in your copy, or Google won't list the page. `content.spec.js` fails if you forget.

## Checking the tests themselves

A test that has never failed proves nothing. To see one catch a real mistake, break
something on purpose, run the tests, then undo it. For example, change
`slug: 'praxis'` to `slug: 'Praxis'` in `assets/js/content.js`: two tests in
`content.spec.js` should fail. Then run `git checkout -- assets/js/content.js`.
