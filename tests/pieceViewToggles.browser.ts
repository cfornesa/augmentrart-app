import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { Pool } from 'pg';
import { setupDatabase } from '../src/server/db/setup.js';
import { seedDrawingFixture } from './photoDrawingFixture.js';
import { PostgresPhotoDrawingStore } from '../src/server/db/photoDrawingStore.js';

assert.ok(process.env.DATABASE_URL);
await setupDatabase();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const fixture = await seedDrawingFixture(pool);
await pool.query('UPDATE pieces SET slug=$1 WHERE id=$2', ['fixture', fixture.piece]);
const store = new PostgresPhotoDrawingStore(pool);
const browser = await chromium.launch();
const maker = await browser.newPage();
const png = Buffer.from(await maker.evaluate(() => {
  const c = document.createElement('canvas'); c.width = 800; c.height = 625;
  const ctx = c.getContext('2d')!; ctx.fillStyle = '#235599'; ctx.fillRect(0, 0, 800, 625);
  return c.toDataURL().split(',')[1]!;
}), 'base64');
await maker.close();
const server = await createServer({
  configFile: false,
  define: { 'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify('fixture') },
  resolve: { alias: { '@clerk/react': fileURLToPath(new URL('./overlay.clerk.ts', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 4219, strictPort: true },
  plugins: [{ name: 'piece-view-toggles-fixture', configureServer(vite) {
    vite.middlewares.use((req, res, next) => {
      if (req.url?.startsWith('/fixture')) {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><html><head><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/pieceViewToggles.mount.tsx"></script></body></html>');
      } else if (req.url?.startsWith('/files/')) {
        res.setHeader('Content-Type', 'image/png'); res.setHeader('Access-Control-Allow-Origin', '*'); res.end(png);
      } else if (req.url === '/api/photo/pieces/fixture/drawing' && req.method === 'GET') {
        void store.read('fixture', fixture.owner).then(d => {
          assert.ok(d);
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ...d, png: d.png?.toString('base64') ?? null, base: d.base?.toString('base64') ?? null }));
        }).catch(error => { console.error(error); res.statusCode = 500; res.end('{}'); });
      } else next();
    });
  } }],
});
try {
  await server.listen();
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    for (const form of ['', '&form=immersive']) {
      await page.goto('http://127.0.0.1:4219/fixture?kind=photo' + form);
      await button('Editor').waitFor();
      assert.equal(await button('Controls').getAttribute('aria-pressed'), 'true');
      assert.equal(await button('Editor').getAttribute('aria-pressed'), 'true');
      await button('Expand view').click();
      await page.waitForFunction(() => document.fullscreenElement?.classList.contains('photo-drawing-frame'));
      const surface = page.locator('.photo-drawing-frame');
      await surface.locator('.photo-fullscreen-exit').waitFor();
      assert.equal(await surface.getByRole('button', { name: 'Exit fullscreen', exact: true }).count(), 1);
      await surface.getByRole('button', { name: 'Controls', exact: true }).waitFor();
      await button('Editor').click();
      assert.equal(await button('Pencil').count(), 0);
      await button('Editor').click();
      await button('Pencil').waitFor();
      await button('Controls').click();
      assert.equal(await button('Editor').count(), 0);
      await button('Controls').click();
      await surface.locator('.photo-fullscreen-exit').click();
      await page.waitForFunction(() => document.fullscreenElement === null);
      await button('Pencil').waitFor();
      await button('Pencil').click();
      await button('Layers').click();
      assert.ok(await page.getByRole('region', { name: 'Layers' }).isVisible());
      await button('Editor').click();
      assert.equal(await button('Pencil').count(), 0);
      assert.equal(await button('Save drawing').count(), 0);
      assert.equal(await page.getByRole('region', { name: 'Layers' }).count(), 0);
      const canvas = page.locator('.photo-drawing-canvas');
      const bounds = (await canvas.boundingBox())!;
      await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
      await page.mouse.down(); await page.mouse.move(bounds.x + bounds.width / 2 + 30, bounds.y + bounds.height / 2 + 20); await page.mouse.up();
      assert.equal(await canvas.evaluate((el: HTMLCanvasElement) => getComputedStyle(el).pointerEvents), 'none');
      let saves = 0;
      page.on('request', request => { if (request.method() === 'POST' && request.url().endsWith('/drawing')) saves++; });
      await page.keyboard.press('Control+s');
      assert.equal(saves, 0);
      const download = page.waitForEvent('download');
      await button('Take screenshot').click(); await download;
      await button('Controls').click();
      assert.equal(await button('Editor').count(), 0);
      assert.equal(await button('Take screenshot').count(), 0);
      assert.equal(await page.locator('.immersive-tools:visible, .scheme-button-group:visible, .photo-drawing:visible').count(), 0);
      assert.ok(await button('Controls').isVisible());
      await page.reload(); await button('Editor').waitFor();
      assert.equal(await button('Editor').getAttribute('aria-pressed'), 'true');
      assert.equal(await button('Controls').getAttribute('aria-pressed'), 'true');
      await page.goto('http://127.0.0.1:4219/fixture?kind=photo&denied=1' + form);
      await button('Controls').waitFor();
      await page.locator('.photo-drawing-frame').waitFor();
      assert.equal(await button('Editor').count(), 0);
      assert.equal(await button('Pencil').count(), 0);
    }
    for (const kind of ['code', '3d']) {
      await page.goto('http://127.0.0.1:4219/fixture?kind=' + kind + '&form=immersive');
      await button('Editor').waitFor();
      assert.ok(await button('Take screenshot').isVisible());
      await button('Expand view').click();
      await page.waitForFunction(() => document.fullscreenElement?.classList.contains('piece-viewer'));
      assert.ok(await page.locator('.piece-viewer').getByRole('button', { name: 'Controls', exact: true }).isVisible());
      assert.equal(await button('Expand view').count(), 1);
      await button('Controls').click();
      await button('Exit fullscreen').click();
      await page.waitForFunction(() => document.fullscreenElement === null);
      await button('Controls').click();
      await button('Controls').click();
      assert.equal(await button('Editor').count(), 0);
      assert.equal(await button('Take screenshot').count(), 0);
      assert.equal(await page.locator('.immersive-tools:visible').count(), 0);
      await button('Controls').click();
      assert.ok(await button('Take screenshot').isVisible());
    }
    await page.close();
    console.log('Piece view toggles passed at ' + width + ' px');
  }
} finally { await server.close(); await browser.close(); await pool.end(); }
