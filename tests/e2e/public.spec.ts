import { expect, test } from '@playwright/test';

const publicPlanets = [
  'Tidal Orbit',
  'Soft Signal',
  'Glass Garden',
  'Moss & Metric',
  'Daybreak Machine',
  'Blue Hour Choir',
];

async function expectNoSidewaysScroll(page: import('@playwright/test').Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test('a signed-out visitor can explore the universe, piece, and artist', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'AugmentrART' })).toBeVisible();
  for (const title of publicPlanets) await expect(page.getByRole('link', { name: new RegExp(title) })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Gallery view' }).getByRole('link', { name: 'Universe' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Gallery view' }).getByRole('link', { name: 'Grid' })).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.getByRole('navigation', { name: 'Gallery view' }).getByRole('link', { name: 'Grid' }).click();
  await expect(page.locator('.piece-card')).toHaveCount(6);
  await expectNoSidewaysScroll(page);

  await page.getByRole('link', { name: /Tidal Orbit/ }).click();
  await expect(page.locator('iframe[title="Tidal Orbit"]')).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.getByRole('link', { name: 'Mira Sol' }).click();
  await expect(page.getByRole('heading', { name: 'Mira Sol' })).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.goBack();
  await expect(page.locator('iframe[title="Tidal Orbit"]')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'AugmentrART' })).toBeVisible();

  await page.goto('/piece/not-a-real-piece');
  await expect(page.getByText('We could not find that.')).toBeVisible();
  await expectNoSidewaysScroll(page);
});
