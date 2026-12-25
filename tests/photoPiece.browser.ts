import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { photoPiece } from '../src/core/photoPiece.js';

const vite = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await vite.listen();
const address = vite.httpServer!.address() as { port: number };
const browser = await chromium.launch();
const id = 'd'.repeat(32);
const code = photoPiece(id, 'Mountain landscape').code;
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const png = await page.evaluate(() => {
      const canvas = document.createElement('canvas'); canvas.width = 800; canvas.height = 400;
      const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#3979a5'; ctx.fillRect(0, 0, 800, 400);
      ctx.fillStyle = '#e4c16f'; ctx.fillRect(0, 0, 80, 400); ctx.fillRect(720, 0, 80, 400);
      return canvas.toDataURL().split(',')[1]!;
    });
    await page.route('**/files/' + id + '*', route => route.fulfill({ contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: Buffer.from(png, 'base64') }));
    await page.route('**/api/**', route => {
      if (new URL(route.request().url()).pathname === '/api/pieces/photo-test') return route.fulfill({ json: { piece: {
        slug: 'photo-test', title: 'Photo test', description: '', artist: { slug: 'artist', name: 'Artist' },
        version: { ...code, versionNumber: 1 }, loveCount: 0,
      } } });
      return route.fulfill({ json: {} });
    });
    await page.goto('http://127.0.0.1:' + address.port + '/piece/photo-test');
    const photo = page.frameLocator('iframe[title="Photo test"]').getByRole('img', { name: 'Mountain landscape' });
    await photo.waitFor();
    const details = await photo.evaluate((img: HTMLImageElement) => ({
      width: img.naturalWidth, height: img.naturalHeight, fit: getComputedStyle(img).objectFit,
      box: img.getBoundingClientRect().width, viewport: window.innerWidth,
    }));
    assert.equal(details.width, 800); assert.equal(details.height, 400);
    assert.equal(details.fit, 'contain'); assert.equal(details.box, details.viewport);
    const thumbnail = await page.evaluate(async ({ code, id }) => {
      const path = '/src/web/features/thumbnails/thumbnailApi.ts';
      const { captureThumbnail } = await import(/* @vite-ignore */ path);
      const blob: Blob | null = await captureThumbnail(code, 'Photo test', { [id]: '' });
      if (!blob) return null;
      const bitmap = await createImageBitmap(blob);
      return { width: bitmap.width, height: bitmap.height, size: blob.size };
    }, { code, id });
    assert.ok(thumbnail && thumbnail.size > 0);
    console.log(width, JSON.stringify(details), 'thumbnail', JSON.stringify(thumbnail));
    await page.close();
  }
} finally { await browser.close(); await vite.close(); }
