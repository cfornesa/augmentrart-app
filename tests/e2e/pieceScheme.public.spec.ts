import { test, expect } from '@playwright/test';

test('piece scheme on the regular page and in fullscreen', async ({ page }) => {
  await page.route('**/api/pieces/scheme-test', route => route.fulfill({ json: { piece: {
    slug: 'scheme-test', title: 'Orbit', description: 'A simulated piece', artist: { slug: 'artist', name: 'Artist' },
    version: { versionNumber: 3, htmlCode: '<div id="augmentrart-settings" data-camera-overlay="on" data-hand-motion="on"></div><p>Art</p>', cssCode: '', generatedCode: '' }
  } } }));
  await page.goto('/piece/scheme-test');
  await expect(page.getByRole('heading', { name: 'Orbit' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'View piece full size' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Take screenshot' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download menu' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Piece controls' }).click();
  await expect(page.getByRole('complementary', { name: 'Piece controls' })).toBeVisible();
  await expect(page.getByText('Version 3')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('complementary', { name: 'Piece controls' })).toBeHidden();
  await page.getByRole('button', { name: 'Expand view' }).click();
  await expect(page.getByRole('button', { name: 'Exit fullscreen' })).toBeVisible();
  await page.getByRole('button', { name: 'Piece controls' }).click();
  await expect(page.getByRole('complementary', { name: 'Piece controls' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Exit fullscreen' }).click();
  await expect(page.getByRole('heading', { name: 'Orbit' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});
