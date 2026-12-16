import { expect, test } from '@playwright/test';
import { seedPieces } from '../../src/server/db/seedData';

const publicPlanets = seedPieces.filter((piece) => piece.status === 'active').map((piece) => piece.title);

// Published pieces beyond the seeds may push a seed piece onto a later page.
async function findPiece(page: import('@playwright/test').Page, title: string) {
  const link = page.getByRole('link', { name: new RegExp(title) }).first();
  const loaded = page.locator('section[aria-label="Public art pieces"][aria-busy="false"]');
  const more = page.getByRole('button', { name: 'More worlds' });
  await expect(loaded).toBeVisible();
  while (await link.count() === 0 && await more.count() > 0) {
    await more.click();
    await expect(loaded).toBeVisible();
  }
  await expect(link).toBeVisible();
  return link;
}

async function expectNoSidewaysScroll(page: import('@playwright/test').Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test('a signed-out visitor can explore the universe, piece, and artist', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Directory' }).getByRole('link')).toHaveText(['Artists', 'Feed']);
  await expect(page.getByRole('heading', { name: 'AugmentrART' })).toBeVisible();
  for (const title of publicPlanets) await findPiece(page, title);
  await expect(page.getByRole('navigation', { name: 'Gallery view' }).getByRole('link', { name: 'Universe' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Gallery view' }).getByRole('link', { name: 'Grid' })).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.getByRole('navigation', { name: 'Gallery view' }).getByRole('link', { name: 'Grid' }).click();
  for (const title of publicPlanets) await findPiece(page, title);
  await expectNoSidewaysScroll(page);

  await (await findPiece(page, 'Tidal Orbit')).click();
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

test('the Artists directory is public, empty by default, and fits phone and desktop widths', async ({ page }) => {
  await page.goto('/artists');
  await expect(page.getByRole('navigation', { name: 'Directory' }).getByRole('link')).toHaveText(['Artists', 'Feed']);
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/artists');
    await expect(page.getByRole('heading', { name: 'Artists' })).toBeVisible();
    await expect(page.getByText('Artists who chose to be listed.')).toBeVisible();
    await expect(page.getByText('No artists have chosen to be listed yet.')).toBeVisible();
    await expectNoSidewaysScroll(page);
    for (const name of ['Artists', 'Feed']) {
      const linkHeight = await page.getByRole('navigation', { name: 'Directory' }).getByRole('link', { name }).evaluate((element) => element.getBoundingClientRect().height);
      expect(linkHeight).toBeGreaterThanOrEqual(44);
    }
  }

  let listed = true;
  await page.route('**/api/directory', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({ artists: listed ? [{ slug: 'mira-sol', name: 'Mira Sol', bio: 'Small worlds shaped by light and quiet motion.' }] : [] }),
  }));
  await page.goto('/artists');
  await expect(page.getByRole('heading', { name: 'Mira Sol' })).toBeVisible();
  await page.getByRole('link', { name: 'Visit Mira Sol' }).click();
  await expect(page).toHaveURL(/\/artist\/mira-sol$/);
  await expect(page.getByRole('heading', { name: 'Mira Sol' })).toBeVisible();
  listed = false;
  await page.goto('/artists');
  await expect(page.getByText('No artists have chosen to be listed yet.')).toBeVisible();
});

test('the Artists page and corner link are available at phone and desktop widths', async ({ page }) => {
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/');
    const corner = page.getByRole('navigation', { name: 'Directory' });
    await expect(corner.getByRole('link', { name: 'Artists' })).toBeVisible();
    await corner.getByRole('link', { name: 'Artists' }).click();
    await expect(page).toHaveURL(/\/artists$/);
    await expect(page.getByRole('heading', { name: 'Artists' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Directory' }).getByRole('link', { name: 'Artists' })).toBeVisible();
    await expectNoSidewaysScroll(page);
  }
});
