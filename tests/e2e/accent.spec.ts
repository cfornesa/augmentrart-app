import { expect, test } from '@playwright/test';
import { clerk } from '@clerk/testing/playwright';

function isLocalBaseUrl(value: string) {
  try { const host = new URL(value).hostname.replace(/^\[|\]$/g, ''); return host === 'localhost' || host === '::1' || /^127(?:\.\d{1,3}){3}$/.test(host); }
  catch { return false; }
}

const missing = [
  ['VITE_CLERK_PUBLISHABLE_KEY', process.env.VITE_CLERK_PUBLISHABLE_KEY],
  ['CLERK_SECRET_KEY', process.env.CLERK_SECRET_KEY],
  ['E2E_CLERK_USER_EMAIL', process.env.E2E_CLERK_USER_EMAIL],
].filter(([, value]) => !value).map(([name]) => name);
const nonLocalBaseUrl = Boolean(process.env.E2E_BASE_URL && !isLocalBaseUrl(process.env.E2E_BASE_URL));
const reason = nonLocalBaseUrl ? 'E2E_BASE_URL points to a non-local host; signed-in specs run only against the local app.' : missing.length ? `Missing ${missing.join(', ')}; signed-in accent checks require the configured test user.` : undefined;
if (reason) console.warn(`[e2e accent] Accent walk skipped: ${reason}`);
test.skip(Boolean(reason), reason ?? 'Signed-in accent flow unavailable.');

test('artist can choose an accent and restore Default at phone and desktop widths', async ({ page }) => {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'Artist profile' })).toBeVisible();
  const address = await page.getByLabel('Address').inputValue();
  const original = await page.locator('input[name="artist-accent"]:checked').locator('..').innerText();
  const defaultRadio = page.getByRole('radio', { name: 'Default' });
  await expect(page.locator('.accent-option')).toHaveCount(7);
  expect(await page.locator('.accent-option').evaluateAll((options) => options.every((option) => option.getBoundingClientRect().height >= 44))).toBe(true);
  await defaultRadio.focus();
  await defaultRadio.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Violet' })).toBeChecked();
  try {
    await page.getByRole('radio', { name: 'Coral' }).check();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await page.goto(`/artist/${encodeURIComponent(address)}`);
    await expect(page.locator('.artist-page')).toHaveCSS('--artist-accent', '#ff9f91');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    await page.goto('/account');
    await page.getByRole('radio', { name: 'Default' }).check();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await page.goto(`/artist/${encodeURIComponent(address)}`);
    await expect(page.locator('.artist-page')).toHaveCSS('--artist-accent', '#cdbfff');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  } finally {
    await page.goto('/account');
    await page.getByRole('radio', { name: original.trim(), exact: true }).check();
    await page.getByRole('button', { name: 'Save' }).click();
  }
});
