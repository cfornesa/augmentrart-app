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
const reason = nonLocalBaseUrl
  ? 'E2E_BASE_URL points to a non-local host; signed-in specs run only against the local app.'
  : missing.length ? `Missing ${missing.join(', ')}; signed-in specs require the configured test user.` : undefined;
if (reason) console.warn(`[e2e workspace] Signed-in flow skipped: ${reason}`);
test.skip(Boolean(reason), reason ?? 'Signed-in flow unavailable.');

async function bearerHeader(page: import('@playwright/test').Page) {
  const pending = page.waitForRequest((request) => request.url().endsWith('/api/me') && Boolean(request.headers().authorization));
  await page.goto('/account');
  return (await pending).headers().authorization!;
}

test('create, find in Drafts, and soft-delete a piece', async ({ page }) => {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const authHeader = await bearerHeader(page);
  await page.goto('/workspace');
  await expect(page.getByRole('heading', { name: 'Your workspace' })).toBeVisible();
  await page.getByRole('button', { name: 'New piece' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
  await expect(page.getByLabel('HTML code')).toBeVisible();
  const title = page.getByLabel('Piece title');
  const pieceTitle = await title.inputValue();
  const slug = new URL(page.url()).pathname.split('/').filter(Boolean).at(-1)!;
  try {
    await page.getByRole('link', { name: 'Back to your workspace' }).click();
    const row = page.locator('.workspace__row').filter({ has: page.locator(`a[href="/workspace/piece/${slug}"]`) });
    await expect(row.getByRole('link', { name: pieceTitle })).toBeVisible();
    await row.getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    await expect(row).toHaveCount(0);
  } finally {
    await page.request.delete(`/api/workspace/pieces/${encodeURIComponent(slug)}`, { headers: { Authorization: authHeader } }).catch(() => {});
  }
});
