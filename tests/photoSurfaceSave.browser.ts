import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';

const server = await createServer({
  configFile: false,
  define: { 'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify('fixture') },
  resolve: { alias: { '@clerk/react': fileURLToPath(new URL('./photoDrawingAuth.ts', import.meta.url)) } },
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
    let drawing: Record<string, unknown> = { png: null, base: null, marks: [], baseErase: [], baseHidden: false,
      background: { colour: '#ffffff', opacity: 100 } }, revision = 0, canSave = true;
    let reads = 0;
    await page.route('**/api/photo/pieces/fixture/drawing', async route => {
      const request = route.request();
      if (request.method() === 'POST') {
        const saved = request.postDataJSON() as Record<string, unknown>;
        drawing = { ...saved, base: saved.base === 'none' ? null : saved.base === 'keep' ? drawing.base : saved.base };
        revision++;
        await route.fulfill({ json: { revision } });
      } else if (request.method() === 'DELETE') {
        drawing = { png: null, base: null, marks: [], baseErase: [], baseHidden: false, background: { colour: '#ffffff', opacity: 100 } }; revision++; await route.fulfill({ json: {} });
      } else { reads++; await route.fulfill({ json: { owner: true, canSave, revision, ...drawing } }); }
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
    const beforeRefresh = reads;
    await page.evaluate(() => window.dispatchEvent(new Event('fixture:auth-refresh')));
    await page.waitForTimeout(100);
    assert.equal(reads, beforeRefresh);
    await page.waitForFunction(() => {
      const c = document.querySelector<HTMLCanvasElement>('.photo-drawing-canvas');
      return Boolean(c?.getContext('2d')?.getImageData(Math.round(c.width*.5), Math.round(c.height*.4), 1, 1).data[3]);
    });
    await button('Save drawing').click();
    await page.getByText('Drawing saved.').waitFor();
    assert.ok(drawing.png);
    await page.reload();
    await button('Clear drawing').waitFor();
    await page.waitForFunction(() => {
      const c = document.querySelector<HTMLCanvasElement>('.photo-drawing-canvas');
      return Boolean(c && c.getContext('2d')?.getImageData(Math.round(c.width*.5), Math.round(c.height*.4), 1, 1).data[3]);
    });
    await button('Cursor').click();
    const pos = (x: number, y: number) => ({ x: b.x + b.width*x, y: b.y + b.height*y });
    let start = pos(.5,.4);
    await page.mouse.click(start.x, start.y);
    await page.locator('.photo-drawing-selection rect').waitFor();
    for (let i = 0; i < 3; i++) {
      await page.mouse.move(start.x, start.y); await page.mouse.down();
      start = pos(.5 + (i+1)*.06, .4 + (i+1)*.04);
      await page.mouse.move(start.x, start.y, { steps: 4 }); await page.mouse.up();
      await page.locator('.photo-drawing-selection rect').waitFor();
    }
    await button('Clear drawing').click();
    await page.getByText('Drawing cleared.').waitFor();
    await button('Undo').click();
    assert.ok((drawing.marks as unknown[]).length);
    // Stored background survives server and device reloads, including opacity.
    drawing.background = { colour: '#123abc', opacity: 37 };
    await page.reload();
    await page.waitForFunction(() => document.querySelector('[data-photo-background]')?.getAttribute('data-photo-background') === '#123abc');
    await button('Save drawing').click();
    await page.getByText('Drawing saved.').waitFor();
    assert.deepEqual(drawing.background, { colour: '#123abc', opacity: 37 });
    const key = 'augmentrart:photo-drawing:fixture:/files/' + 'a'.repeat(32);
    await page.evaluate(({ key }) => localStorage.setItem(key, JSON.stringify({ version: 1, marks: [], base: null,
      baseErase: [], baseHidden: false, background: { colour: '#abcdef', opacity: 21 } })), { key });
    await page.reload();
    await page.waitForFunction(() => document.querySelector('[data-photo-background]')?.getAttribute('data-photo-background') === '#123abc');
    revision = 0; canSave = false;
    drawing = { png: null, base: null, marks: [], baseErase: [], baseHidden: false, background: { colour: '#ffffff', opacity: 100 } };
    await page.reload();
    await page.waitForFunction(() => document.querySelector('[data-photo-background]')?.getAttribute('data-photo-background') === '#abcdef');
    await button('Save drawing').click();
    await page.getByRole('status').getByText('Saved on this device only.').waitFor();
    const local = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key);
    assert.deepEqual(local.background, { colour: '#abcdef', opacity: 21 });
    canSave = true;
    await page.reload();
    await button('Save drawing').click();
    await page.getByText('Drawing saved.').waitFor();
    assert.deepEqual(drawing.background, { colour: '#abcdef', opacity: 21 });
    assert.equal(await page.evaluate(key => localStorage.getItem(key), key), null);
    await page.close();
    console.log(width, 'save, reload and clear passed with simulated sign-in and API');
  }
} finally { await browser.close(); await server.close(); }
