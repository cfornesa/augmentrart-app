import { expect, test, type Page } from '@playwright/test';
import { clerk } from '@clerk/testing/playwright';
import { compareFeedItems, FEED_PAGE_SIZE, FEED_SHOW, FEED_SORT, type FeedPage } from '../../src/core/feedRules.js';

function local(value: string) {
  try { return /^(localhost|127\.\d+\.\d+\.\d+|::1)$/.test(new URL(value).hostname.replace(/^\[|\]$/g, '')); }
  catch { return false; }
}
const missing = ['VITE_CLERK_PUBLISHABLE_KEY', 'CLERK_SECRET_KEY', 'E2E_CLERK_USER_EMAIL', 'DATABASE_URL'].filter(k => !process.env[k]);
const reason = missing.length ? 'Missing ' + missing.join(', ')
  : !local(process.env.DATABASE_URL!) || (process.env.E2E_BASE_URL && !local(process.env.E2E_BASE_URL))
    ? 'Signed-in feed seeding requires a local app and database.' : undefined;
if (reason) console.warn('[e2e feed] Signed-in flows skipped: ' + reason);

async function signIn(page: Page) {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const pending = page.waitForRequest(r => r.url().endsWith('/api/me') && Boolean(r.headers().authorization));
  await page.goto('/account');
  return { Authorization: (await pending).headers().authorization! };
}

test('a signed-out visitor can browse the feed', async ({ page }) => {
  await page.goto('/feed');
  await expect(page.getByRole('heading', { name: 'Feed' })).toBeVisible();
  await expect(page.getByLabel('Show')).toHaveValue('everything');
  await expect(page.getByLabel('Sort')).toHaveValue('newest');
  await expect(page.getByRole('article').first()).toBeVisible();
});

test.describe('feed with locally seeded content', () => {
  test.skip(Boolean(reason), reason ?? 'Signed-in flow unavailable.');

  test('empty posts view on a fresh database', async ({ page }) => {
    await page.goto('/feed?show=posts');
    const response = await page.request.get('/api/feed?show=posts');
    const data = await response.json() as FeedPage;
    if (data.items.length) {
      const why = 'The posts feed already contains published posts; empty state needs a fresh disposable database.';
      console.warn('[e2e feed] ' + why);
      test.skip(true, why);
    }
    await expect(page.getByText('Nothing here yet.')).toBeVisible();
  });

  test('show, sort, More and visibility follow the route', async ({ page }) => {
    test.setTimeout(120_000);
    const headers = await signIn(page);
    const posts: string[] = [];
    const pieces: string[] = [];
    const prefix = 'E2E feed ' + Date.now();
    try {
      const draft = await page.request.post('/api/writing/posts', { headers, data: { title: prefix + ' draft', body: 'Hidden draft.' } });
      expect(draft.status()).toBe(201);
      const draftSlug = (await draft.json() as { post: { slug: string } }).post.slug;
      posts.push(draftSlug);
      const piece = await page.request.post('/api/workspace/pieces', { headers, data: { title: prefix + ' draft' } });
      expect(piece.status()).toBe(201);
      const pieceSlug = (await piece.json() as { piece: { slug: string } }).piece.slug;
      pieces.push(pieceSlug);
      for (let i = 0; i <= FEED_PAGE_SIZE; i++) {
        const created = await page.request.post('/api/writing/posts', { headers, data: { title: prefix + ' ' + i, body: 'Feed test words.' } });
        expect(created.status()).toBe(201);
        const post = (await created.json() as { post: { slug: string; versionId: number } }).post;
        posts.push(post.slug);
        expect((await page.request.post('/api/writing/posts/' + post.slug + '/status', {
          headers, data: { versionId: post.versionId, to: 'published' },
        })).ok()).toBeTruthy();
      }
      const loved = posts.at(-1)!;
      expect((await page.request.post('/api/posts/' + loved + '/love', { headers })).ok()).toBeTruthy();
      try {
        await page.goto('/feed');
        for (const show of FEED_SHOW) {
          await page.getByLabel('Show').selectOption(show);
          for (const sort of FEED_SORT) {
            await page.getByLabel('Sort').selectOption(sort);
            const response = await page.request.get('/api/feed', { params: { show, sort } });
            expect(response.ok()).toBeTruthy();
            const data = await response.json() as FeedPage;
            expect(data.items).toEqual([...data.items].sort((a, b) => compareFeedItems(a, b, sort)));
            expect(data.items.some(item => item.slug === draftSlug || item.slug === pieceSlug)).toBe(false);
            if (show !== 'everything') expect(data.items.every(item => item.kind === (show === 'pieces' ? 'piece' : 'post'))).toBe(true);
            const titles = page.getByRole('article').getByRole('heading');
            await expect(titles).toHaveText(data.items.map(item => item.title));
          }
        }
        await page.getByLabel('Show').selectOption('posts');
        await page.getByLabel('Sort').selectOption('newest');
        const next = await (await page.request.get('/api/feed?show=posts&sort=newest&offset=' + FEED_PAGE_SIZE)).json() as FeedPage;
        expect(next.items.length).toBeGreaterThan(0);
        await page.getByRole('button', { name: 'More' }).click();
        await expect(page.getByRole('article')).toHaveCount(FEED_PAGE_SIZE + next.items.length);
        await expect(page.getByRole('article').last().getByRole('heading')).toHaveText(next.items.at(-1)!.title);
      } finally {
        await page.request.delete('/api/posts/' + loved + '/love', { headers });
      }
    } finally {
      for (const slug of posts) await page.request.delete('/api/writing/posts/' + slug, { headers });
      for (const slug of pieces) await page.request.delete('/api/workspace/pieces/' + slug, { headers });
    }
  });
});
