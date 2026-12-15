/* content.js is the file you (or an agent) edit most, and a mistake in it fails silently:
   a typo in a slug gives a card that links to a 404, and nothing on the page looks wrong.
   These tests read content.js themselves, so adding a project or post needs no change here. */
const { test, expect } = require('@playwright/test');
const { loadContent, visiblePosts, hiddenPosts, isComingSoon, postTitle, existsExactCase, fileForUrl, watchForErrors } = require('./helpers');

const content = loadContent();
const featured = list => list.filter(item => item.featured);

test.describe('projects in content.js', () => {
  for (const project of content.projects) {
    test(`"${project.slug}" has its page, its image and the right title`, async ({ page, baseURL }) => {
      expect(existsExactCase(`projects/${project.slug}.html`),
        `projects/${project.slug}.html should exist (the slug must match the file name exactly, capitals included)`).toBe(true);
      if (project.image) {
        expect(existsExactCase(project.image), `the card image ${project.image} should exist, capitals included`).toBe(true);
      }

      const errors = watchForErrors(page, baseURL);
      const response = await page.goto('/projects/' + project.slug);
      expect(response.status()).toBe(200);
      await expect(page.locator('h1[data-field="title"]')).toHaveText(project.title);
      await expect(page).toHaveTitle(project.title + content.titleSuffix);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', project.description || project.summary);
      await expect(page.locator('meta[name="robots"][content*="noindex"]'),
        'a published page must not be hidden from Google: delete the template\'s robots line').toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }
});

test.describe('posts in content.js', () => {
  for (const post of visiblePosts(content)) {
    test(`"${post.slug}" has its page and the right title`, async ({ page, baseURL }) => {
      expect(existsExactCase(`posts/${post.slug}.html`), `posts/${post.slug}.html should exist, capitals included`).toBe(true);

      const errors = watchForErrors(page, baseURL);
      const response = await page.goto('/posts/' + post.slug);
      expect(response.status()).toBe(200);
      await expect(page.locator('h1[data-field="title"]')).toHaveText(postTitle(content, post));
      await expect(page).toHaveTitle(postTitle(content, post) + content.titleSuffix);
      await expect(page.locator('meta[name="robots"][content*="noindex"]'),
        'a published page must not be hidden from Google: delete the template\'s robots line').toHaveCount(0);
      if (!isComingSoon(content, post)) {
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', post.description || post.summary);
      }
      expect(errors).toEqual([]);
    });
  }

  for (const post of hiddenPosts(content)) {
    test(`unpublished "${post.slug}" sends visitors to the blog`, async ({ page }) => {
      await page.goto('/posts/' + post.slug);
      await expect(page).toHaveURL(/\/blog(\.html)?$/);
    });
  }
});

test.describe('lists built from content.js', () => {
  test('home page shows the featured projects and posts, in order', async ({ page }) => {
    await page.goto('/');
    const projectLimit = Number(await page.locator('#work [data-list]').getAttribute('data-limit')) || Infinity;
    const postLimit = Number(await page.locator('#writing [data-list]').getAttribute('data-limit')) || Infinity;

    await expect(page.locator('#work .project-card h3'))
      .toHaveText(featured(content.projects).slice(0, projectLimit).map(p => p.title));
    await expect(page.locator('#writing .post-row h3'))
      .toHaveText(featured(visiblePosts(content)).slice(0, postLimit).map(p => postTitle(content, p)));
  });

  test('/projects lists every project', async ({ page }) => {
    await page.goto('/projects');
    await expect(page.locator('.project-card h3')).toHaveText(content.projects.map(p => p.title));
  });

  test('/blog lists every published post and no unpublished one', async ({ page }) => {
    await page.goto('/blog');
    await expect(page.locator('.post-row h3')).toHaveText(visiblePosts(content).map(p => postTitle(content, p)));
  });

  test('every card links to a page that loads', async ({ page, request }) => {
    for (const listPage of ['/', '/projects', '/blog']) {
      await page.goto(listPage);
      const hrefs = await page.locator('a.project-card, a.post-row').evaluateAll(links => links.map(a => a.href));
      for (const href of hrefs) {
        expect((await request.get(href)).status(), `card on ${listPage} links to ${href}`).toBe(200);
        expect(fileForUrl(new URL(href).pathname), `card on ${listPage} links to ${href}: no file with those exact capitals`).not.toBeNull();
      }
    }
  });
});
