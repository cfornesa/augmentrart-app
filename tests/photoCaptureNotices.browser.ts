import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
const server = await createServer({
  configFile: false,
  define: { 'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify('fixture') },
  resolve: { alias: { '@clerk/react': fileURLToPath(new URL('./overlay.clerk.ts', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 4219, strictPort: true },
  plugins: [{ name: 'photo-notices-fixture', configureServer(vite) {
    vite.middlewares.use((req, res, next) => {
      if (req.url === '/fixture') {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><html><head><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/photoCaptureNotices.mount.tsx"></script></body></html>');
      } else if (req.url?.startsWith('/files/')) {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Content-Type', 'image/svg+xml');
        res.end('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="200"><rect width="800" height="200" fill="#2468ac"/></svg>');
      } else next();
    });
  }}],
});
await server.listen();
const browser = await chromium.launch();
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, acceptDownloads: true });
    await page.route('**/api/photo/pieces/fixture/drawing', async route => {
      await route.fulfill({ json: route.request().method() === 'POST' ? { revision: 1 } :
        { owner: true, canSave: true, revision: 0, png: null, base: null, marks: [], baseErase: [], baseHidden: false, background: { colour: '#ffffff', opacity: 100 } } });
    });
    await page.goto('http://127.0.0.1:4219/fixture');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const canvas = page.locator('.photo-drawing-canvas');
    await button('Pencil').click();
    async function draw() {
      const b = (await canvas.boundingBox())!;
      await page.mouse.move(b.x + b.width * .4, b.y + b.height * .5);
      await page.mouse.down(); await page.mouse.move(b.x + b.width * .6, b.y + b.height * .5); await page.mouse.up();
    }
    await draw(); await button('Save drawing').click();
    await page.getByText('Drawing saved.').waitFor();
    console.log(width, 'after save', await page.locator('[role=status]').allTextContents());
    await draw();
    const download = page.waitForEvent('download');
    await button('Take screenshot').click();
    const file = await download;
    console.log(width, 'after screenshot', await page.locator('[role=status]').allTextContents());
    const bytes: Buffer[] = [];
    for await (const chunk of await file.createReadStream()) bytes.push(Buffer.from(chunk));
    const data = 'data:image/png;base64,' + Buffer.concat(bytes).toString('base64');
    const pixels = await page.evaluate(async (url) => {
      const image = await createImageBitmap(await (await fetch(url)).blob());
      const c = document.createElement('canvas'); c.width = image.width; c.height = image.height;
      const ctx = c.getContext('2d')!; ctx.drawImage(image, 0, 0);
      const x = Math.round(c.width * .5), y = Math.round(c.height * .5);
      const area = ctx.getImageData(x - 4, y - 4, 9, 9).data;
      let black = false;
      for (let i = 0; i < area.length; i += 4)
        if (area[i]! < 10 && area[i + 1]! < 10 && area[i + 2]! < 10 && area[i + 3] === 255) black = true;
      return { corner: Array.from(ctx.getImageData(0, 0, 1, 1).data),
        photo: Array.from(ctx.getImageData(Math.round(c.width * .2), y, 1, 1).data), black };
    }, data);
    console.log(width, 'pixels', pixels);
    assert.deepEqual(pixels.corner, [255,255,255,255]);
    assert.deepEqual(pixels.photo, [36,104,172,255]);
    assert.ok(pixels.black);
    assert.equal(await page.getByText('Drawing saved.').count(), 0);
    await draw(); await button('Save drawing').click();
    await page.getByText('Drawing saved.').waitFor();
    assert.equal(await page.getByText('No picture could be taken.').count(), 0);
    // Force a failed frame reply to exercise the stale screenshot notice.
    await page.frames().find(f => f !== page.mainFrame())!.evaluate(() => {
      window.addEventListener('message', event => {
        if (event.data?.type !== 'augmentrart:capture') return;
        event.stopImmediatePropagation();
        parent.postMessage({ type: 'augmentrart:thumbnail', request: event.data.request, image: null }, '*');
      }, { capture: true, once: true });
    });
    await button('Take screenshot').click();
    await page.getByText('No picture could be taken.').waitFor();
    await button('Save drawing').click();
    await page.getByText('Drawing saved.').waitFor();
    assert.equal(await page.getByText('No picture could be taken.').count(), 0);
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
