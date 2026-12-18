import { expect, test } from '@playwright/test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

test.use({ storageState: async ({}, use, info) => {
  await use(path.join(os.tmpdir(), `augmentrart-app-e2e-auth-state-${info.project.name}.json`));
} });

const artist = { slug: 'thumbnail-artist', name: 'Thumbnail Artist', bio: '' };
const pieces = [
  { slug: 'tidal-orbit', title: 'Tidal Orbit', thumbnailUrl: '/files/thumbnail-walk-picture' },
  { slug: 'empty', title: 'Empty world', thumbnailUrl: null },
  { slug: 'broken', title: 'Broken world', thumbnailUrl: '/files/thumbnail-walk-broken' },
  { slug: 'later', title: 'Later world', thumbnailUrl: '/files/thumbnail-walk-picture' },
].map(piece => ({ ...piece, artist, description: '', updatedAt: '2026-01-01T00:00:00Z' }));

const picture = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
  <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#31206c"/><stop offset="1" stop-color="#ef9279"/></linearGradient></defs>
  <path fill="url(#sky)" d="M0 0h160v120H0z"/><circle cx="105" cy="40" r="20" fill="#ffe0a3"/>
  <path d="M0 88 34 49 63 80 93 58 160 91V120H0z" fill="#44346f"/>
  <path d="m0 99 44-20 46 18 35-21 35 13v31H0z" fill="#191837"/>
</svg>`;

test('thumbnail presentation and paging across all public views', async ({ page }, info) => {
  await page.route('**/files/thumbnail-walk-picture', route => route.fulfill({ contentType: 'image/svg+xml', body: picture }));
  await page.route('**/files/thumbnail-walk-broken', route => route.fulfill({ status: 404 }));
  await page.route('**/api/pieces?*', route => {
    const offset = Number(new URL(route.request().url()).searchParams.get('offset'));
    return route.fulfill({ json: { pieces: offset ? pieces.slice(3) : pieces.slice(0, 3), total: 4 } });
  });
  await page.route('**/api/artists/thumbnail-artist?*', route => {
    const offset = Number(new URL(route.request().url()).searchParams.get('offset'));
    return route.fulfill({ json: { artist, pieces: offset ? pieces.slice(3) : pieces.slice(0, 3), hasMore: !offset } });
  });
  const evidence = path.join(os.tmpdir(), 'augmentrart-s8-03-evidence');
  await fs.mkdir(evidence, { recursive: true });
  for (const view of ['universe', 'grid', 'artist'] as const) {
    await page.goto(view === 'universe' ? '/' : view === 'grid' ? '/?view=grid' : '/artist/thumbnail-artist');
    await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: 'Account' })).toBeVisible();
  await page.keyboard.press('Escape');
    const items = view === 'universe' ? page.locator('.planet') : page.locator('.piece-card');
    await expect(items).toHaveCount(3);
    await expect(items.nth(0).getByRole('img', { includeHidden: true })).toHaveCount(1);
    const image = items.nth(0).locator('img');
    await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    for (const index of [1, 2]) await expect(items.nth(index).locator('.thumbnail-tile--empty')).toHaveCount(1);
    for (const title of ['Tidal Orbit', 'Empty world', 'Broken world']) await expect(page.getByText(title, { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: path.join(evidence, `${info.project.name}-${view}.png`), fullPage: true, animations: 'disabled' });
    if (view === 'universe') {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      expect(await items.first().locator('.planet__orb').evaluate(el => getComputedStyle(el).animationName)).toBe('none');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
    }
    await page.getByRole('button', { name: view === 'artist' ? 'More' : 'More worlds' }).click();
    await expect(items).toHaveCount(4);
    await expect(items.nth(3).locator('img')).toHaveAttribute('src', '/files/thumbnail-walk-picture');
    const open = view === 'universe' ? items.first() : items.first().getByRole('link', { name: 'Tidal Orbit' });
    await open.click();
    await expect(page).toHaveURL(/\/piece\/tidal-orbit$/);
    await expect(page.getByRole('heading', { name: 'Tidal Orbit' })).toBeVisible();
  }
});
