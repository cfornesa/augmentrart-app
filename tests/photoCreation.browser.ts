import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';

const server = await createServer({
  configFile: false,
  resolve: { alias: { '@clerk/react': fileURLToPath(new URL('./overlay.clerk.ts', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 4219, strictPort: true },
  plugins: [{ name: 'creation-fixture', configureServer(vite) {
    vite.middlewares.use((req, res, next) => {
      if (req.url === '/view/fixture') {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><html><head><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/photoCreation.mount.tsx"></script></body></html>');
      } else if (req.url?.startsWith('/files/')) {
        res.setHeader('Content-Type', 'image/svg+xml');
        res.end('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"/>');
      } else next();
    });
  }}],
});
await server.listen();
const browser = await chromium.launch();
let failures = 0;
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(1500);
    let mode = 'free';
    await page.route('**/api/editor/pieces/fixture', route => route.fulfill({ json: {
      piece: { status: 'active' }, version: { htmlCode: '<div id="augmentrart-settings"></div>' }
    } }));
    await page.route('**/api/download/pieces/fixture/estimate', route => route.fulfill({ json: {} }));
    await page.route('**/api/uploads?**', async route => {
      if (route.request().method() === 'POST') await route.fulfill({ json: { file: { id: 'a'.repeat(32), name: 'chosen.png' } } });
      else await route.fulfill({ json: { files: [{ id: 'a'.repeat(32), name: 'chosen.png', role: 'image', access: 'test', title: 'Photo', state: 'ready' }], total: 1 } });
    });
    await page.route('**/api/uploads/*/details', route => route.fulfill({ json: {} }));
    await page.route('**/api/photo/pieces', async route => {
      const body = route.request().postDataJSON();
      if (mode === 'taken') await route.fulfill({ status: 409, json: { error: 'slug_taken' } });
      else if (mode === 'bad') await route.fulfill({ status: 400, json: { error: 'invalid', field: 'slug' } });
      else { await route.fulfill({ status: 201, json: { piece: { slug: body.slug ?? 'photo-piece' } } }); }
    });
    await page.goto('http://127.0.0.1:4219/view/fixture');
    async function check(name: string, fn: () => Promise<void>) {
      try { await fn(); console.log(width, name, 'passed'); }
      catch (error) { failures++; console.log(width, name, String(error)); }
    }
    await check('creation address', async () => {
      await page.getByRole('button', { name: 'Photo', exact: true }).click();
      const address = page.getByRole('textbox', { name: 'Address', exact: true });
      assert.equal(await address.inputValue({ timeout: 1500 }), 'photo-piece');
      const title = page.getByRole('textbox', { name: 'Title', exact: true });
      await title.fill('Moon Study');
      assert.equal(await address.inputValue(), 'moon-study');
      await address.fill('free-address');
      await page.getByRole('button', { name: 'Create photo piece' }).click();
      await page.waitForFunction(() => location.hash === '#free-address');
    });
    await check('address errors', async () => {
      await page.goto('http://127.0.0.1:4219/view/fixture');
      await page.getByRole('button', { name: 'Photo', exact: true }).click();
      const address = page.getByRole('textbox', { name: 'Address', exact: true });
      for (const [next, value, message] of [
        ['taken', 'taken-address', 'That address is taken.'],
        ['bad', 'Bad Address', 'That address has an invalid format.'],
      ]) {
        mode = next!;
        await address.fill(value!);
        await page.getByRole('button', { name: 'Create photo piece' }).click();
        await page.getByRole('alert').getByText(message!, { exact: true }).waitFor();
        assert.equal(new URL(page.url()).hash, '');
      }
      mode = 'free';
    });
    await check('chosen file name', async () => {
      await page.goto('http://127.0.0.1:4219/view/fixture');
      await page.locator('input[type=file]').setInputFiles({ name: 'chosen.png', mimeType: 'image/png', buffer: Buffer.from('fixture') });
      await page.getByRole('heading', { name: 'Confirm chosen.png' }).waitFor();
      assert.equal(await page.locator('input[type=file]').evaluate((input: HTMLInputElement) => input.files?.[0]?.name), 'chosen.png');
    });
    await check('expanded button tops', async () => {
      await page.getByRole('button', { name: 'Cancel', exact: true }).click();
      await page.getByRole('button', { name: 'Download menu' }).waitFor();
      await page.getByRole('button', { name: 'Fullscreen', exact: true }).click();
      await page.waitForFunction(() => Boolean(document.fullscreenElement));
      const boxes = await page.locator('.control-bar :is(button, a)').evaluateAll(nodes => nodes.map(n => {
        const r = n.getBoundingClientRect(); return [n.getAttribute('aria-label'), r.top];
      }));
      console.log(width, 'button tops', JSON.stringify(boxes));
      assert.ok(boxes.length > 2);
      assert.equal(new Set(boxes.map(b => b[1])).size, 1);
      await page.evaluate(() => document.exitFullscreen());
    });
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
assert.equal(failures, 0);
