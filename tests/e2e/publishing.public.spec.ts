import { expect, test } from '@playwright/test';
import express from 'express';
import { createServer } from 'vite';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { resolve } from 'node:path';

for (const [mode, result] of [
  ['success', 'Picture thumbnail saved.'], ['tile', 'Title tile saved.'], ['many', 'Picture thumbnail saved.'],
  ['failure', 'Thumbnail could not be saved.'], ['timeout', 'Thumbnail could not be saved.'],
] as const) test('publish feedback: ' + mode, async ({ page }) => {
  const app = express();
  const vite = await createServer({ configFile: false, server: { middlewareMode: true },
    plugins: [{ name: 'walk-fixes-auth', enforce: 'pre', resolveId(id) { if (id === '@clerk/react') return resolve('tests/walkFixesAuth.ts'); } }] });
  app.get(['/workspace/piece/test', '/workspace/piece/test/publish', '/workspace/create'], (_request, response) => response.type('html').send(
    '<!doctype html><html><body><div id="root"></div><script type="module" src="/tests/walkFixes.mount.tsx"></script></body></html>'));
  app.use(vite.middlewares);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  try {
    await page.goto(base + '/workspace/create');
    await expect(page.getByText('You have 7 of 10 runs left. Each run comes back 24 hours after you use it.')).toBeVisible();
    await page.goto(base + '/workspace/piece/test');
    const title = page.getByLabel('Piece title');
    await expect(title).toHaveValue('Current title');
    await title.fill('Taken title');
    await title.press('Tab');
    await expect(page.getByRole('alert')).toHaveText('You already have a piece called Taken title. Choose another title.');

    await page.goto(base + '/workspace/piece/test/publish?capture=' + mode);
    const publish = page.getByRole('button', { name: 'Publish with this description' });
    await expect(publish).toBeVisible();
    await publish.click();
    await expect(page.getByRole('status')).toContainText('Making the thumbnail');
    await expect(page.getByRole('status')).toContainText(result);
    await expect(page.getByRole('status')).toContainText('Published.');
    await page.getByRole('button', { name: 'Unpublish' }).click();
    await expect(page.getByRole('status')).not.toContainText('thumbnail saved');
    await expect(page.getByRole('status')).not.toContainText('Title tile saved.');
  } finally { server.close(); await vite.close(); }
});
