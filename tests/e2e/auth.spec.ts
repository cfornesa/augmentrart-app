import { clerk } from '@clerk/testing/playwright';
import { expect, test } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';

const missingAuthNames = [
  ['VITE_CLERK_PUBLISHABLE_KEY', process.env.VITE_CLERK_PUBLISHABLE_KEY],
  ['CLERK_SECRET_KEY', process.env.CLERK_SECRET_KEY],
  ['E2E_CLERK_USER_EMAIL', process.env.E2E_CLERK_USER_EMAIL],
].filter(([, value]) => !value).map(([name]) => name);
const isRemote = Boolean(process.env.E2E_BASE_URL);
const localAuthSkipReason = !isRemote && missingAuthNames.length
  ? `Missing ${missingAuthNames.join(', ')}; local Clerk auth checks require the configured development instance.`
  : undefined;
const signedInSkipReason = isRemote
  ? 'E2E_BASE_URL is set; only signed-out auth checks run against deployed addresses.'
  : missingAuthNames.length
    ? `Missing ${missingAuthNames.join(', ')}; signed-in auth checks require the configured Clerk test user.`
    : undefined;

if (signedInSkipReason) console.warn(`[e2e auth] Signed-in flows skipped: ${signedInSkipReason}`);
if (localAuthSkipReason) console.warn(`[e2e auth] Auth checks skipped: ${localAuthSkipReason}`);

async function expectNoSidewaysScroll(page: import('@playwright/test').Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test.describe('signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test.skip(Boolean(localAuthSkipReason), localAuthSkipReason ?? 'Local Clerk auth checks are unavailable.');

  test('home shows the universe with one sign-in link', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'AugmentrART' })).toBeVisible();
    for (const title of ['Tidal Orbit', 'Soft Signal', 'Glass Garden', 'Moss & Metric', 'Daybreak Machine', 'Blue Hour Choir']) {
      await expect(page.getByRole('link', { name: new RegExp(title) })).toBeVisible();
    }
    await expect(page.getByRole('navigation', { name: 'Gallery view' }).getByRole('link', { name: 'Universe' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Gallery view' }).getByRole('link', { name: 'Grid' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toHaveCount(1);
    await expectNoSidewaysScroll(page);
  });

  test('/account leads to the sign-in screen', async ({ page }) => {
    await page.goto('/account');
    await expect(page).toHaveURL(/\/sign-in/);
    await expect(page.locator('.cl-signIn-root')).toBeVisible();
  });

  test('GET /api/me without a session answers 401', async ({ request }) => {
    const response = await request.get('/api/me');
    expect(response.status()).toBe(401);
  });

  test('sign-in and sign-up screens render Clerk components', async ({ page }) => {
    await page.goto('/sign-in');
    await expect(page.locator('.cl-signIn-root')).toBeVisible();
    await page.goto('/sign-up');
    await expect(page.locator('.cl-signUp-root')).toBeVisible();
  });
});

test.describe('signed in', () => {
  test.skip(Boolean(signedInSkipReason), signedInSkipReason ?? 'Signed-in setup is unavailable.');
  test.use({
    storageState: async ({}, use, testInfo) => {
      await use(path.join(os.tmpdir(), `augmentrart-app-e2e-auth-state-${testInfo.project.name}.json`));
    },
  });

  test('account profile, public artist page, taken address, security, and sign out', async ({ page }) => {
    await page.goto('/account');
    await expect(page.getByRole('heading', { name: 'Artist profile' })).toBeVisible();
    const name = page.getByLabel('Name');
    const address = page.getByLabel('Address');
    const bio = page.getByLabel('Bio');
    await expect(name).not.toHaveValue('');
    const originalBio = await bio.inputValue();
    const originalAddress = await address.inputValue();
    await expect(address).not.toHaveValue('');
    const changedBio = `${originalBio}${originalBio ? ' ' : ''}E2E bio check ${Date.now()}`;

    try {
      await bio.fill(changedBio);
      await page.getByRole('button', { name: 'Save' }).click();
      await expect(page.getByText('Saved', { exact: true })).toBeVisible();
      await page.reload();
      await expect(bio).toHaveValue(changedBio);
      await page.goto(`/artist/${encodeURIComponent(originalAddress)}`);
      await expect(page.getByText(changedBio, { exact: true })).toBeVisible();

      await page.goto('/account');
      await address.fill('mira-sol');
      await page.getByRole('button', { name: 'Save' }).click();
      await expect(page.getByText('That address is taken.')).toBeVisible();

      await page.getByRole('link', { name: 'Sign-in and security' }).first().click();
      await expect(page.locator('.cl-userProfile-root')).toBeVisible();
    } finally {
      await page.goto('/account');
      await expect(bio).toBeVisible();
      await bio.fill(originalBio);
      await page.getByRole('button', { name: 'Save' }).click();
      await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    }

    await page.goto('/');
    await clerk.signOut({ page });
    await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible();
  });
});
