/* Shared helpers for the tests. Nothing here needs editing when you add a project or post:
   the tests read content.js and the folder of .html files themselves. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

/** Runs assets/js/content.js the way the browser does and returns window.SITE_CONTENT. */
function loadContent() {
  const code = fs.readFileSync(path.join(ROOT, 'assets/js/content.js'), 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);
  return sandbox.window.SITE_CONTENT;
}

/* The same rules site.js uses for hideNonPublicPosts and postsComingSoon. */
const isHiddenPost = (content, post) => !!content.hideNonPublicPosts && !post.public;
const visiblePosts = content => content.posts.filter(p => !isHiddenPost(content, p));
const hiddenPosts = content => content.posts.filter(p => isHiddenPost(content, p));
const isComingSoon = (content, post) => !!content.postsComingSoon && !post.public;
const postTitle = (content, post) => (isComingSoon(content, post) ? post.title + ' — Coming soon' : post.title);

/** Every .html file the site serves, with the URL Vercel serves it at (clean URLs, no .html). */
function allPages() {
  const skip = new Set(['.git', '.vercel', 'node_modules', 'tests']);
  const pages = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!skip.has(entry.name)) walk(full);
        continue;
      }
      if (!entry.name.endsWith('.html') || /^_(preview|probe)/.test(entry.name)) continue;
      const file = path.relative(ROOT, full).split(path.sep).join('/');
      const url = ('/' + file.replace(/\.html$/, '')).replace(/\/index$/, '') || '/';
      pages.push({ file, url });
    }
  })(ROOT);
  return pages.sort((a, b) => a.url.localeCompare(b.url));
}

const isTemplate = page => /-template\.html$/.test(page.file);

/** True only if the file exists with exactly this capitalization. Windows and macOS ignore
    capitals in file names, Vercel does not: on Windows, fs.existsSync('projects/Praxis.html')
    finds praxis.html, while the live site answers /projects/Praxis with a 404. */
function existsExactCase(relativePath) {
  let dir = ROOT;
  for (const name of relativePath.split(/[\\/]+/).filter(Boolean)) {
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory() || !fs.readdirSync(dir).includes(name)) return false;
    dir = path.join(dir, name);
  }
  return true;
}

/** The file Vercel serves for a URL path (clean URLs), matched with exact capitals, or null. */
function fileForUrl(pathname) {
  const p = decodeURIComponent(pathname).replace(/^\/+|\/+$/g, '');
  const candidates = p === '' ? ['index.html'] : [p, p + '.html', p + '/index.html'];
  return candidates.find(c => existsExactCase(c) && fs.statSync(path.join(ROOT, c)).isFile()) || null;
}

/** The pages a visitor can actually reach: no templates, no unpublished posts (they redirect). */
function publicPages() {
  const content = loadContent();
  const hidden = new Set(hiddenPosts(content).map(p => '/posts/' + p.slug));
  return allPages().filter(p => !isTemplate(p) && !hidden.has(p.url));
}

/** Starts collecting problems while a page loads: JavaScript errors, and any of this site's
    own files that fail to load. Failures on other sites (a CDN outage, say) are ignored:
    they are not a bug in this site and would make the tests fail at random. */
function watchForErrors(page, baseURL) {
  const origin = new URL(baseURL).origin;
  const errors = [];
  page.on('pageerror', e => errors.push(`JavaScript error: ${e.message}`));
  page.on('console', m => {
    if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(`console.error: ${m.text()}`);
  });
  page.on('response', r => {
    const url = r.url();
    if (!url.startsWith(origin) || url.includes('/_vercel/')) return; // Vercel analytics only exists on Vercel
    if (r.status() >= 400) errors.push(`${r.status()} for ${url.slice(origin.length)}`);
  });
  return errors;
}

module.exports = {
  ROOT, loadContent, visiblePosts, hiddenPosts, isComingSoon, postTitle,
  allPages, isTemplate, publicPages, existsExactCase, fileForUrl, watchForErrors,
};
