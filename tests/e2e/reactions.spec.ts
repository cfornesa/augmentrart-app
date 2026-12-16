import { expect, test, type Page } from '@playwright/test';
import { clerk } from '@clerk/testing/playwright';

function local(value: string) {
  try { return /^(localhost|127\.\d+\.\d+\.\d+|::1)$/.test(new URL(value).hostname.replace(/^\[|\]$/g, '')); }
  catch { return false; }
}
const missing = ['VITE_CLERK_PUBLISHABLE_KEY', 'CLERK_SECRET_KEY', 'E2E_CLERK_USER_EMAIL', 'DATABASE_URL'].filter(k => !process.env[k]);
const reason = missing.length ? 'Missing ' + missing.join(', ')
  : !local(process.env.DATABASE_URL!) || (process.env.E2E_BASE_URL && !local(process.env.E2E_BASE_URL))
    ? 'Signed-in reactions require a local app and database.' : undefined;
if (reason) console.warn('[e2e reactions] Signed-in flows skipped: ' + reason);

async function signIn(page: Page) {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const pending = page.waitForRequest(r => r.url().endsWith('/api/me') && Boolean(r.headers().authorization));
  await page.goto('/account');
  return { Authorization: (await pending).headers().authorization! };
}

test('a visitor sees the count and sign-in link and cannot love', async ({ page }) => {
  await page.goto('/piece/tidal-orbit');
  await expect(page.getByRole('link', { name: /Sign in to love \d+/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Love/ })).toHaveCount(0);
  expect((await page.request.post('/api/pieces/tidal-orbit/love')).status()).toBe(401);
});

test.describe('love, signed in locally', () => {
  test.skip(Boolean(reason), reason ?? 'Signed-in flow unavailable.');

  test('love a piece and a post, reload, and take both loves back', async ({ page }) => {
    const headers = await signIn(page);
    const created = await page.request.post('/api/writing/posts', { headers, data: { title: 'E2E love ' + Date.now(), body: 'A post for the love test.' } });
    expect(created.status()).toBe(201);
    const { post } = await created.json() as { post: { slug: string; versionId: number } };
    const targets = [{ kind: 'pieces', slug: 'tidal-orbit', path: '/piece/tidal-orbit' },
      { kind: 'posts', slug: post.slug, path: '/post/' + post.slug }];
    const changed: typeof targets = [];
    try {
      expect((await page.request.post('/api/writing/posts/' + post.slug + '/status', {
        headers, data: { versionId: post.versionId, to: 'published' },
      })).ok()).toBeTruthy();
      for (const target of targets) {
        const endpoint = '/api/' + target.kind + '/' + target.slug + '/love';
        const initial = await page.request.get(endpoint, { headers });
        expect(initial.ok()).toBeTruthy();
        const state = await initial.json() as { loved: boolean; loveCount: number };
        // Preserve an existing love on the seeded piece.
        if (state.loved) {
          const why = 'The test artist already loves this piece; use a clean disposable database.';
          console.warn('[e2e reactions] ' + why);
          test.skip(true, why);
        }
        await page.goto(target.path);
        const button = page.getByRole('button', { name: /Love/ });
        await expect(button).toHaveAttribute('aria-pressed', 'false');
        changed.push(target);
        await button.click();
        await expect(button).toHaveAttribute('aria-pressed', 'true');
        await expect.poll(async () => (await (await page.request.get(endpoint, { headers })).json() as { loved: boolean }).loved).toBe(true);
        await page.reload();
        await expect(button).toHaveAttribute('aria-pressed', 'true');
        await button.click();
        await expect(button).toHaveAttribute('aria-pressed', 'false');
        await expect.poll(async () => (await (await page.request.get(endpoint, { headers })).json() as { loved: boolean }).loved).toBe(false);
      }
    } finally {
      for (const target of changed) await page.request.delete('/api/' + target.kind + '/' + target.slug + '/love', { headers });
      expect((await page.request.delete('/api/writing/posts/' + post.slug, { headers })).ok()).toBeTruthy();
    }
  });
});
