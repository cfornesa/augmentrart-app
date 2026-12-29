import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';

const server = await createServer({
  configFile: false,
  define: { 'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify('fixture') },
  resolve: { alias: { '@clerk/react': fileURLToPath(new URL('./overlay.clerk.ts', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 4219, strictPort: true },
  plugins: [{ name: 'photo-presentation-fixture', configureServer(vite) {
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
    let canSave = true;
    let stored: Record<string, unknown> | null = null;
    await page.route('**/api/photo/pieces/fixture/drawing', async route => {
      if (route.request().method() === 'POST') {
        stored = { ...route.request().postDataJSON(), base: null, revision: 1 };
        await route.fulfill({ json: { revision: 1 } });
      } else await route.fulfill({ json: { owner: canSave, canSave, revision: 0, png: null, base: null,
        marks: [], baseErase: [], baseHidden: false, background: { colour: '#ffffff', opacity: 100 }, ...stored } });
    });
    await page.goto('http://127.0.0.1:4219/fixture');
    await page.getByRole('button', { name: 'Pencil', exact: true }).waitFor();
    const names = await page.locator('.photo-drawing button').evaluateAll(els => els.map(e => e.getAttribute('aria-label')));
    assert.deepEqual(names, ['Cursor','Pencil','Paint','Eraser','Line','Rectangle','Circle','Colour','Background colour','Layers','Undo','Redo','Save drawing']);
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const layout = await page.evaluate(() => {
      const tools = document.querySelector('.photo-drawing-tools')!.getBoundingClientRect();
      const actions = document.querySelector('.photo-drawing-actions')!.getBoundingClientRect();
      const bar = document.querySelector('.photo-drawing')!.getBoundingClientRect();
      const swatch = document.querySelector('.photo-colour-swatch')!;
      return { toolsRight: tools.right, actionsRight: actions.right, barRight: bar.right,
        width: swatch.getBoundingClientRect().width, height: swatch.getBoundingClientRect().height,
        radius: getComputedStyle(swatch).borderRadius };
    });
    assert.equal(layout.actionsRight, layout.barRight);
    assert.ok(layout.toolsRight <= layout.actionsRight);
    assert.equal(layout.width, layout.height); assert.notEqual(layout.radius, '50%');
    for (const name of ['Cursor','Pencil','Paint','Eraser','Line','Rectangle','Circle']) {
      await button(name).click();
      assert.equal(await page.locator('.photo-drawing-banner').textContent(), name);
    }
    assert.equal(await page.getByText('Freehand drawing needs a pointer.').count(), 0);
    await button('Circle').click();
    assert.equal(await page.locator('.photo-drawing-banner').count(), 0);
    await button('Colour').click();
    await page.getByRole('textbox', { name: 'Hex colour' }).fill('#ab1234');
    await button('Close colour picker').click();
    assert.equal(await page.locator('.photo-colour-swatch').evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(171, 18, 52)');
    await button('Background colour').click();
    await page.getByRole('textbox', { name: 'Hex colour' }).fill('#12ab34');
    await button('Close colour picker').click();
    const download = page.waitForEvent('download');
    await button('Take screenshot').click();
    const chunks: Buffer[] = [];
    for await (const chunk of await (await download).createReadStream()) chunks.push(Buffer.from(chunk));
    const png = 'data:image/png;base64,' + Buffer.concat(chunks).toString('base64');
    const corner = await page.evaluate(async url => {
      const image = await createImageBitmap(await (await fetch(url)).blob());
      const c = document.createElement('canvas'); c.width = image.width; c.height = image.height;
      const ctx = c.getContext('2d')!; ctx.drawImage(image, 0, 0);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data);
    }, png);
    assert.deepEqual(corner, [18,171,52,255]);
    const warning = () => page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })));
    assert.equal(await warning(), true);
    await button('Save drawing').click();
    await page.getByText('Drawing saved.', { exact: true }).waitFor();
    await page.getByText('Drawing saved.', { exact: true }).waitFor({ state: 'hidden', timeout: 7000 });
    assert.equal(await warning(), false);
    await page.reload();
    await button('Background colour').waitFor();
    await page.waitForFunction(() => document.querySelector<HTMLElement>('[data-photo-background]')?.dataset.photoBackground === '#12ab34');
    await button('Pencil').click();
    async function draw() {
      const b = (await page.locator('.photo-drawing-canvas').boundingBox())!;
      await page.mouse.move(b.x + b.width * .4, b.y + b.height * .5);
      await page.mouse.down(); await page.mouse.move(b.x + b.width * .6, b.y + b.height * .5); await page.mouse.up();
    }
    await draw(); assert.equal(await warning(), true);
    await button('Clear drawing').click(); assert.equal(await warning(), false);
    await draw(); assert.equal(await warning(), true);
    await button('Save drawing').click();
    await page.getByText('Drawing saved.', { exact: true }).waitFor();
    assert.equal(await warning(), false);
    await draw(); assert.equal(await warning(), true);
    await button('Undo').click(); assert.equal(await warning(), false);
    canSave = false; stored = null; // Start an independent device-only drawing.
    await page.reload();
    await button('Pencil').click(); await draw();
    assert.equal(await warning(), false);
    await button('Save drawing').click();
    await page.getByRole('status').getByText('Saved on this device only.', { exact: true }).waitFor();
    await page.reload();
    await page.getByText('Saved on this device only.', { exact: true }).waitFor();
    await page.getByText('Saved on this device only.', { exact: true }).waitFor({ state: 'hidden', timeout: 7000 });
    assert.equal(await page.locator('[data-photo-background]').getAttribute('data-photo-background'), '#ffffff');
    const ink = await page.locator('.photo-drawing-canvas').evaluate((c: HTMLCanvasElement) =>
      c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0));
    assert.equal(ink, true);
    await button('Clear drawing').click();
    assert.equal(await page.evaluate(() => localStorage.length), 0);
    assert.equal(await page.locator('.photo-drawing-banner').count(), 0);
    await button('Pencil').click(); await draw();
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
    await button('Save drawing').click();
    await page.getByText('Could not save the drawing on this device.', { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => localStorage.length), 0);
    console.log(width, 'toolbar, banner, background PNG, warning, local restore/clear/refusal passed');
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
