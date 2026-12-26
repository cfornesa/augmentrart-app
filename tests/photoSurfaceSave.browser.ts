import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';

const server = await createServer({
  configFile: false,
  define: { 'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify('fixture') },
  resolve: { alias: { '@clerk/react': fileURLToPath(new URL('./overlay.clerk.ts', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 4218, strictPort: true },
  plugins: [{ name: 'photo-save-fixture', configureServer(vite) {
    vite.middlewares.use((req, res, next) => {
      if (req.url === '/fixture') {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><html><head><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/photoSurfaceSave.mount.tsx"></script></body></html>');
      } else if (req.url?.startsWith('/files/')) {
        res.setHeader('Content-Type', 'image/svg+xml');
        res.end('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="625"><rect width="800" height="625" fill="#2468ac"/></svg>');
      } else next();
    });
  }}],
});
await server.listen();
const browser = await chromium.launch();
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    let png: string | null = null, revision = 0;
    await page.route('**/api/photo/pieces/fixture/drawing', async route => {
      const request = route.request();
      if (request.method() === 'POST') {
        png = request.postDataBuffer()!.toString('base64'); revision++;
        await route.fulfill({ json: { revision } });
      } else if (request.method() === 'DELETE') {
        png = null; revision++; await route.fulfill({ json: {} });
      } else await route.fulfill({ json: { owner: true, canSave: true, revision, png } });
    });
    await page.goto('http://127.0.0.1:4218/fixture');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const canvas = page.locator('.photo-drawing-canvas');
    await button('Save drawing').waitFor();
    assert.equal(await button('Clear drawing').count(), 0);
    await button('Pencil').click();
    const b = (await canvas.boundingBox())!;
    await page.mouse.move(b.x+b.width*.4,b.y+b.height*.4); await page.mouse.down();
    await page.mouse.move(b.x+b.width*.6,b.y+b.height*.4,{steps:10}); await page.mouse.up();
    await button('Save drawing').click();
    await page.getByText('Drawing saved.').waitFor();
    assert.ok(png);
    await page.reload();
    await button('Clear drawing').waitFor();
    await page.waitForFunction(() => {
      const c = document.querySelector<HTMLCanvasElement>('.photo-drawing-canvas');
      return Boolean(c && c.getContext('2d')?.getImageData(Math.round(c.width*.5), Math.round(c.height*.4), 1, 1).data[3]);
    });
    page.once('dialog', dialog => void dialog.accept());
    await button('Clear drawing').click();
    await page.getByText('Drawing cleared.').waitFor();
    assert.equal(await button('Clear drawing').count(), 0);
    assert.equal(png, null);
    await page.close();
    console.log(width, 'save, reload and clear passed with simulated sign-in and API');
  }
} finally { await browser.close(); await server.close(); }
