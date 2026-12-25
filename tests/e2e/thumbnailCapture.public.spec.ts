import { expect, test } from '@playwright/test';
import express from 'express';
import { createServer } from 'vite';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';

test('thumbnail capture embeds CSS pictures, composes placed media and stores a title tile on failure', async ({ page }) => {
  const app = express();
  const vite = await createServer({ configFile: false, server: { middlewareMode: true } });
  const picture = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#ff0000"/></svg>';
  app.get('/picture.svg', (_req, res) => res.type('svg').send(picture));
  app.get('/', (_req, res) => res.type('html').send('<!doctype html><body></body>'));
  app.use(vite.middlewares);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  try {
    await page.goto(base);
    const result = await page.evaluate(async () => {
      const path = '/src/web/features/thumbnails/thumbnailApi.ts';
      const { captureThumbnail, thumbnailApi } = await import(path);
      async function pixel(blob: Blob | null, x: number, y: number) {
        if (!blob) return null;
        const bitmap = await createImageBitmap(blob);
        const canvas = document.createElement('canvas'); canvas.width = bitmap.width; canvas.height = bitmap.height;
        const ctx = canvas.getContext('2d')!; ctx.drawImage(bitmap, 0, 0);
        return [...ctx.getImageData(x, y, 1, 1).data];
      }
      const empty = { htmlCode: '', cssCode: '', generatedCode: '' };
      const css = await captureThumbnail({ ...empty, htmlCode: '<div class="art"></div>', cssCode: '.art{position:fixed;inset:0;background-image:url(/picture.svg);background-size:cover}' }, 'CSS');
      const placed = await captureThumbnail({ ...empty, htmlCode: '<div style="position:fixed;inset:0;background:blue"></div><img data-media-id="placed" src="/picture.svg" style="position:fixed;left:0;top:0;width:100px;height:100px">' }, 'Placed');
      let stored: Blob | null = null;
      const originalFetch = window.fetch;
      window.fetch = async (input, init) => {
        if (String(input).startsWith('/api/thumbnails/')) { stored = init!.body as Blob; return Response.json({ id: 'tile' }); }
        return originalFetch(input, init);
      };
      const id = await thumbnailApi.capture('token', 1, { ...empty, generatedCode: 'throw new Error("broken")' }, 'Broken title', {});
      return { css: await pixel(css, 50, 50), placed: await pixel(placed, 300, 200), id, tile: await pixel(stored, 0, 0) };
    });
    expect.soft(result.css).toEqual([255, 0, 0, 255]);
    expect.soft(result.placed).toEqual([0, 0, 255, 255]);
    expect.soft(result.id).toBe('title-tile:tile');
    expect.soft(result.tile).toBeTruthy();
  } finally { server.close(); await vite.close(); }
});
