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
if (reason) console.warn(`[e2e directory] Signed-in flow skipped: ${reason}`);
test.skip(Boolean(reason), reason ?? 'Signed-in flow unavailable.');

test('artist listing and photo visibility toggles control public pages', async ({ page }) => {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  await page.goto('/account');
  const slug = await page.getByLabel('Address').inputValue();
  const artistName = await page.getByLabel('Name').inputValue();
  const listed = page.getByRole('switch', { name: 'Show me in the artist directory' });
  const photoPublic = page.getByRole('switch', { name: 'Show my profile photo on my artist page' });
  const originalListed = await listed.isChecked();
  const originalPhoto = await photoPublic.isChecked();
  try {
    if (originalListed) { await listed.uncheck(); await page.getByRole('button', { name: 'Save' }).click(); }
    if (originalPhoto) { await photoPublic.uncheck(); await page.getByRole('button', { name: 'Save' }).click(); }
    await page.goto('/artists');
    await expect(page.getByRole('link', { name: `Visit ${artistName}` })).toHaveCount(0);
    await page.goto('/account');
    await listed.check(); await page.getByRole('button', { name: 'Save' }).click();
    await page.goto('/artists');
    await expect(page.getByRole('link', { name: /Visit/ })).toBeVisible();
    await page.goto(`/artist/${encodeURIComponent(slug)}`);
    await expect(page.locator('.artist-profile__photo')).toHaveCount(0);
    await page.goto('/account');
    await photoPublic.check(); await page.getByRole('button', { name: 'Save' }).click();
    await page.goto(`/artist/${encodeURIComponent(slug)}`);
    await expect(page.locator('.artist-profile__photo')).toBeVisible();
  } finally {
    await page.goto('/account');
    const currentListed = page.getByRole('switch', { name: 'Show me in the artist directory' });
    const currentPhoto = page.getByRole('switch', { name: 'Show my profile photo on my artist page' });
    await currentListed.setChecked(originalListed);
    await currentPhoto.setChecked(originalPhoto);
    await page.getByRole('button', { name: 'Save' }).click();
  }
});
