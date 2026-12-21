import { test, expect } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';

test.describe('visitor', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('regular controls, capture and failure', async ({ page }, info) => {
    const dir = path.join(os.tmpdir(), 'augmentrart-s8-05-evidence');
    await fs.mkdir(dir, { recursive: true });
    await page.goto('/piece/tidal-orbit');
    await expect(page.getByRole('link', { name: /Sign in to love/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Download' })).toHaveCount(0);
    await page.screenshot({ path: path.join(dir, info.project.name + '.png') });
    await page.getByRole('button', { name: 'Fullscreen', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Exit fullscreen' })).toBeVisible();
    await page.getByRole('button', { name: 'Exit fullscreen' }).click();
    await page.route('**/api/pieces/tidal-orbit', async route => {
      const response = await route.fetch();
      const data = await response.json();
      data.piece.version = { htmlCode: '<canvas width="100" height="100"></canvas>', cssCode: '', generatedCode: "document.querySelector('canvas').getContext('2d').fillRect(0,0,100,100)" };
      await route.fulfill({ json: data });
    });
    await page.reload();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Take screenshot' }).click();
    expect((await download).suggestedFilename()).toBe('tidal-orbit.png');
    await page.unroute('**/api/pieces/tidal-orbit');
    await page.goto('/piece/soft-signal');
    await page.getByRole('button', { name: 'Take screenshot' }).click();
    await expect(page.getByText('No picture could be taken.')).toBeVisible();
    await page.route('**/api/pieces/tidal-orbit', async route => {
      const response = await route.fetch();
      const data = await response.json();
      data.piece.version.generatedCode = "throw new Error('test')";
      await route.fulfill({ json: data });
    });
    await page.goto('/piece/tidal-orbit');
    await expect(page.getByText('This piece could not run.')).toBeVisible();
  });
});

test.describe('signed in', () => {
  test.use({ storageState: async ({}, use, info) => {
    await use(path.join(os.tmpdir(), 'augmentrart-app-e2e-auth-state-' + info.project.name + '.json'));
  } });
  test('other and owner actions', async ({ page }) => {
    const req = page.waitForRequest(r => r.url().endsWith('/api/me') && Boolean(r.headers().authorization));
    await page.goto('/account');
    const headers = { Authorization: (await req).headers().authorization! };
    await page.goto('/piece/tidal-orbit');
    await expect(page.getByRole('button', { name: /Love/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Download' })).toHaveCount(0);
    const created = await page.request.post('/api/workspace/pieces', { headers, data: { templateId: 'blank' } });
    expect(created.ok()).toBeTruthy();
    const { piece } = await created.json();
    try {
      const pub = await page.request.post('/api/publishing/pieces/' + piece.slug + '/status', { headers, data: { to: 'active' } });
      expect(pub.ok()).toBeTruthy();
      await page.goto('/piece/' + piece.slug);
      await page.getByRole('button', { name: 'Download menu' }).click();
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: /Full ZIP/ }).click();
      expect((await download).suggestedFilename()).toBe(piece.slug + '.zip');
    } finally {
      await page.request.delete('/api/workspace/pieces/' + piece.slug, { headers });
    }
  });
});
