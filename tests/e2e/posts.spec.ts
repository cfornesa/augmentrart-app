import { expect, test, type Page } from '@playwright/test';
import { clerk } from '@clerk/testing/playwright';

function local(value: string) {
  try { return /^(localhost|127\.\d+\.\d+\.\d+|::1)$/.test(new URL(value).hostname.replace(/^\[|\]$/g, '')); }
  catch { return false; }
}
const missing = ['VITE_CLERK_PUBLISHABLE_KEY', 'CLERK_SECRET_KEY', 'E2E_CLERK_USER_EMAIL', 'DATABASE_URL'].filter(k => !process.env[k]);
const reason = missing.length ? 'Missing ' + missing.join(', ')
  : !local(process.env.DATABASE_URL!) || (process.env.E2E_BASE_URL && !local(process.env.E2E_BASE_URL))
    ? 'Signed-in posts require a local app and database.' : undefined;
if (reason) console.warn('[e2e posts] Signed-in flows skipped: ' + reason);

async function signIn(page: Page, email: string) {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: email });
  const pending = page.waitForRequest(r => r.url().endsWith('/api/me') && Boolean(r.headers().authorization));
  await page.goto('/account');
  return { Authorization: (await pending).headers().authorization! };
}

test.describe('posts, signed in locally', () => {
  test.skip(Boolean(reason), reason ?? 'Signed-in flow unavailable.');

  test('create a draft, publish through the screens, and read it signed out', async ({ page, browser, baseURL }) => {
    const headers = await signIn(page, process.env.E2E_CLERK_USER_EMAIL!);
    let slug: string | undefined;
    const visitor = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
    try {
      await page.goto('/workspace/posts');
      await page.getByRole('link', { name: 'New post' }).click();
      const title = 'E2E post ' + Date.now() + ' <b>title</b>';
      const words = '<img src=x onerror=alert(1)> Words from the post browser test.';
      await page.getByLabel('Title', { exact: true }).fill(title);
      await page.getByLabel('Your words').fill(words);
      await expect(page.getByLabel('Your words')).toHaveValue(words);
      await page.getByRole('button', { name: 'Save', exact: true }).click();
      await expect(page).not.toHaveURL(/\/workspace\/posts\/new$/);
      await expect(page).toHaveURL(/\/workspace\/posts\/[^/]+$/);
      slug = new URL(page.url()).pathname.split('/').at(-1)!;
      await expect(page.getByRole('status')).toHaveText('Saved.');
      const publicPage = await visitor.newPage();
      expect((await publicPage.request.get('/api/posts/' + slug)).status()).toBe(404);
      await publicPage.goto('/post/' + slug);
      await expect(publicPage.getByText('We could not find that.')).toBeVisible();
      await page.getByRole('button', { name: 'Publish', exact: true }).click();
      await expect(page.getByRole('status')).toHaveText('Published.');
      await publicPage.goto('/post/' + slug);
      await expect(publicPage.getByRole('heading', { name: title })).toBeVisible();
      await expect(publicPage.locator('.posts__words')).toHaveText(words);
      await expect(publicPage.locator('.posts__words img')).toHaveCount(0);
      await publicPage.goto('/feed');
      const excerpt = publicPage.locator('.feed__excerpt').filter({ hasText: words });
      await expect(excerpt).toBeVisible();
      await expect(excerpt.locator('img')).toHaveCount(0);
    } finally {
      await visitor.close();
      if (slug) expect((await page.request.delete('/api/writing/posts/' + slug, { headers })).ok()).toBeTruthy();
    }
  });

  test("another artist's post cannot be edited", async ({ page, browser, baseURL }) => {
    const email = process.env.E2E_CLERK_SECOND_USER_EMAIL;
    if (!email) {
      const why = 'E2E_CLERK_SECOND_USER_EMAIL is missing; a second test artist is needed to create a real foreign post.';
      console.warn('[e2e posts] ' + why);
      test.skip(true, why);
    }
    const other = await browser.newContext({ baseURL });
    const otherPage = await other.newPage();
    let headers: { Authorization: string } | undefined;
    let slug: string | undefined;
    try {
      headers = await signIn(otherPage, email!);
      const created = await otherPage.request.post('/api/writing/posts', { headers, data: { title: 'E2E foreign ' + Date.now(), body: 'Foreign draft.' } });
      expect(created.status()).toBe(201);
      slug = (await created.json() as { post: { slug: string } }).post.slug;
      const mine = await signIn(page, process.env.E2E_CLERK_USER_EMAIL!);
      await page.goto('/workspace/posts/' + slug);
      await expect(page.getByText('We could not find that.')).toBeVisible();
      expect((await page.request.get('/api/writing/posts/' + slug, { headers: mine })).status()).toBe(404);
      expect((await page.request.post('/api/writing/posts/' + slug + '/versions', {
        headers: mine, data: { versionId: 1, title: 'Forbidden', body: 'Forbidden' },
      })).status()).toBe(404);
    } finally {
      if (slug && headers) expect((await otherPage.request.delete('/api/writing/posts/' + slug, { headers })).ok()).toBeTruthy();
      await other.close();
    }
  });
});
