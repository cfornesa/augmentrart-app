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
if (reason) console.warn(`[e2e publishing] Signed-in flow skipped: ${reason}`);
test.skip(Boolean(reason), reason ?? 'Signed-in flow unavailable.');

async function bearerHeader(page: import('@playwright/test').Page) {
  const pending = page.waitForRequest((request) => request.url().endsWith('/api/me') && Boolean(request.headers().authorization));
  await page.goto('/account');
  return (await pending).headers().authorization!;
}

test('publish with and without a description, unpublish, archive, and return to drafts', async ({ page }) => {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const authHeader = await bearerHeader(page);
  const artistSlug = await page.getByLabel('Address').inputValue();
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'New piece' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
  await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
  const slug = new URL(page.url()).pathname.split('/').filter(Boolean).at(-1)!;
  const title = await page.getByLabel('Piece title').inputValue();
  try {
    await page.getByRole('link', { name: 'Publish…' }).click();
    await expect(page.getByRole('button', { name: 'Publish with this description' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Publish without a description' })).toBeVisible();
    await page.getByLabel('Description').fill('A description from the browser test.');
    await page.getByRole('button', { name: 'Publish with this description' }).click();
    await expect(page.getByRole('status')).toContainText('Making the thumbnail');
    await expect(page.getByRole('status')).toContainText('Published.');
    await expect(page.getByRole('status')).toContainText(/Thumbnail saved|Thumbnail could not be made\. Open the editor to try again\./);
    await expect(page.getByRole('status').getByRole('link', { name: 'See it in the universe' })).toBeVisible();
    await page.goto('/');
    await expect(page.getByRole('link', { name: new RegExp(title) })).toBeVisible();
    await page.goto(`/artist/${encodeURIComponent(artistSlug)}`);
    await expect(page.getByRole('link', { name: new RegExp(title) })).toBeVisible();
    await page.getByRole('link', { name: new RegExp(title) }).click();
    await expect(page).toHaveURL(new RegExp(`/piece/${encodeURIComponent(slug)}$`));
    await expect(page.getByText('A description from the browser test.')).toBeVisible();
    await page.goto(`/workspace/piece/${encodeURIComponent(slug)}/publish`);
    await page.getByRole('button', { name: 'Unpublish' }).click();
    await expect(page.getByText('Back to drafts. Only you can see it.')).toBeVisible();
    await page.getByRole('button', { name: 'Publish without a description' }).click();
    await page.goto(`/piece/${encodeURIComponent(slug)}`);
    await expect(page.getByText('A description from the browser test.')).toHaveCount(0);
    await page.goto(`/workspace/piece/${encodeURIComponent(slug)}/publish`);
    await page.getByRole('button', { name: 'Put away' }).click();
    await expect(page.getByText('Put away. This piece is archived.')).toBeVisible();
    await page.getByRole('button', { name: 'Move to drafts' }).click();
    await expect(page.getByText('Back in drafts. Only you can see it.')).toBeVisible();
  } finally {
    await page.request.delete(`/api/workspace/pieces/${encodeURIComponent(slug)}`, { headers: { Authorization: authHeader } }).catch(() => {});
  }
});
