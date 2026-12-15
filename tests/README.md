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

## Known failures (as of December 15, 2026)

When these were written, 16 of 96 tests failed, all because of real problems on the site:

- **Placeholder text**:
  - "Your Name" in the tab title on `/projects` and `/blog`.
  - "© 2026 Your Name" in the footers of `/projects`, `/blog` and the Blue Ocean post.
  - Placeholder descriptions on `/`, `/projects` and `/blog`.
  - `project-four`, `-five` and `-six` are unfinished pages that anyone can open.
    Finish or delete them.
- **Templates** have no `noindex`, so search engines may list them.
- **Broken link**: `project-six` links to `/projects/project-one`, which doesn't exist.
- **Hustle Cup**: `/hustlecup` says "Coming soon to the App Store", but the invite page
  links to the App Store. One of the two is out of date.
- **File sizes**:
  - `0g.MOV` is 37 MB.
  - `praxis2.png`, `CAD-Cristar.png`, `dronev4.png` and `tiktok.png` are over 1 MB.

## Checking the tests themselves

A test that has never failed proves nothing. To see one catch a real mistake, break
something on purpose, run the tests, then undo it. For example, change
`slug: 'praxis'` to `slug: 'Praxis'` in `assets/js/content.js`: two tests in
`content.spec.js` should fail. Then run `git checkout -- assets/js/content.js`.
