import { expect, test } from '@playwright/test';
import { clerk } from '@clerk/testing/playwright';

function isLocalBaseUrl(value: string) {
  try { const host = new URL(value).hostname.replace(/^\[|\]$/g, ''); return host === 'localhost' || host === '::1' || /^127(?:\.\d{1,3}){3}$/.test(host); }
  catch { return false; }
}
const nonLocalBaseUrl = Boolean(process.env.E2E_BASE_URL && !isLocalBaseUrl(process.env.E2E_BASE_URL));
const missing = [
  ['VITE_CLERK_PUBLISHABLE_KEY', process.env.VITE_CLERK_PUBLISHABLE_KEY],
  ['CLERK_SECRET_KEY', process.env.CLERK_SECRET_KEY],
  ['E2E_CLERK_USER_EMAIL', process.env.E2E_CLERK_USER_EMAIL],
].filter(([, value]) => !value).map(([name]) => name);
const reason = nonLocalBaseUrl ? 'E2E_BASE_URL points to a non-local host; signed-in specs run only against the local app.' : missing.length ? `Missing ${missing.join(', ')}; signed-in specs require the configured test user.` : undefined;
if (reason) console.warn(`[e2e editor] Signed-in flow skipped: ${reason}`);
test.skip(Boolean(reason), reason ?? 'Signed-in flow unavailable.');

async function bearerHeader(page: import('@playwright/test').Page) {
  const pending = page.waitForRequest((request) => request.url().endsWith('/api/me') && Boolean(request.headers().authorization));
  await page.goto('/account');
  return (await pending).headers().authorization!;
}

test('edit, save, undo, restore, and reject a stale save', async ({ page, context }) => {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const authHeader = await bearerHeader(page);
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'New piece' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
  await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
  const editorUrl = page.url();
  const slug = new URL(editorUrl).pathname.split('/').filter(Boolean).at(-1)!;
  const html = page.getByLabel('HTML code');
  try {
    await html.fill('<h1>First browser version</h1>');
    await expect(page.frameLocator('iframe').getByRole('heading', { name: 'First browser version' })).toBeVisible();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('status')).toContainText('Saved as version');
    await page.reload();
    await expect(page.frameLocator('iframe').getByRole('heading', { name: 'First browser version' })).toBeVisible();
    const staleBaseVersion = (await (await page.request.get(`/api/editor/pieces/${encodeURIComponent(slug)}`, { headers: { Authorization: authHeader } })).json()).version.id as number;
    await html.fill('<h1>Newer version from another page</h1>');
    await page.getByRole('button', { name: 'Save' }).click();
    const second = await context.newPage();
    await second.goto('/');
    const staleResult = await second.evaluate(async ({ slug, authorization, baseVersionId }) => {
      const response = await fetch(`/api/editor/pieces/${encodeURIComponent(slug)}/versions`, {
        method: 'POST',
        headers: { Authorization: authorization, 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseVersionId, htmlCode: '<h1>Stale version</h1>', cssCode: '', generatedCode: '' }),
      });
      return { status: response.status, payload: await response.json() };
    }, { slug, authorization: authHeader, baseVersionId: staleBaseVersion });
    expect(staleResult.status).toBe(409);
    expect(staleResult.payload.error).toBe('stale');
    await second.close();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('button', { name: 'Undo' })).toBeEnabled();
    await expect(page.frameLocator('iframe').getByRole('heading', { name: 'First browser version' })).toBeVisible();
    await page.getByRole('listitem').filter({ hasText: 'Version 3' }).getByRole('button', { name: 'Restore' }).click();
    await expect(page.getByRole('status')).toContainText('Restored as version');
    await expect(page.frameLocator('iframe').getByRole('heading', { name: 'Newer version from another page' })).toBeVisible();
    await page.getByRole('tab', { name: 'JS' }).click();
    await page.getByLabel('JS code').fill('throw new Error("broken preview")');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('alert').getByText('This piece could not run.')).toBeVisible();
    await page.getByRole('alert').getByRole('button', { name: 'Undo' }).click();
    await expect(page.frameLocator('iframe').getByRole('heading', { name: 'Newer version from another page' })).toBeVisible();
  } finally {
    await page.request.delete(`/api/workspace/pieces/${encodeURIComponent(slug)}`, { headers: { Authorization: authHeader } }).catch(() => {});
  }
});


test('editor and publish explain a missing artist', async ({ page }) => {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  await page.route('**/api/editor/pieces/*', route => route.fulfill({ status: 404, json: { error: 'no_artist' } }));
  await page.route('**/api/publishing/pieces/*', route => route.fulfill({ status: 404, json: { error: 'no_artist' } }));
  for (const path of ['/workspace/piece/example', '/workspace/piece/example/publish']) {
    await page.goto(path);
    await expect(page.getByText('Set up your artist page first.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to your account' })).toHaveAttribute('href', '/account');
  }
});
