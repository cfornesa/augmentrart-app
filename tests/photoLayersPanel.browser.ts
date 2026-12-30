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
    const mark = (id: number, x: number) => ({ id, kind: 'line', points: [{ x, y: 80 }, { x: x + 60, y: 80 }],
      colour: '#ff0000', width: 2, hidden: false, erase: [] });
    let saved: any;
    await page.route('**/api/photo/pieces/fixture/drawing', async route => {
      if (route.request().method() === 'POST') {
        saved = route.request().postDataJSON(); await route.fulfill({ json: { revision: 2 } });
      } else await route.fulfill({ json: { owner: true, canSave: true, revision: 1, png: null, base: null,
        marks: [mark(1, 100), mark(2, 300)], baseErase: [], baseHidden: false, background: { colour: '#ffffff', opacity: 100 } } });
    });
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    await page.goto('http://127.0.0.1:4219/fixture');
    const canvas = page.getByLabel('Photo drawing');
    await button('Pencil').click();
    await canvas.waitFor();
    const initialBox = (await canvas.boundingBox())!;
    await page.mouse.click(initialBox.x + initialBox.width * .15, initialBox.y + initialBox.height * .7);
    const notice = page.getByRole('status');
    await notice.getByText('Drawings are not saved unless you press Save').waitFor();
    await notice.getByText('Drawings are not saved unless you press Save').waitFor({ state: 'hidden', timeout: 7000 });
    await button('Undo').click();
    await button('Cursor').click();
    const box = (await canvas.boundingBox())!;
    const at = (x: number, y: number) => [box.x + x / 800 * box.width, box.y + y / 200 * box.height] as const;
    await page.mouse.click(...at(130, 80));
    await page.keyboard.down('Shift'); await page.mouse.click(...at(330, 80)); await page.keyboard.up('Shift');
    assert.equal(await page.locator('.photo-drawing-selection rect').count(), 1);
    await page.mouse.move(...at(130, 80)); await page.mouse.down();
    await page.mouse.move(...at(750, 80)); await page.mouse.up();
    await button('Layers').click();
    const panel = page.getByRole('region', { name: 'Layers' });
    await panel.waitFor();
    const bounds = (await panel.boundingBox())!;
    assert.ok(bounds.width <= width);
    if (width === 375) assert.ok(bounds.height <= (await page.locator('.photo-drawing-frame').boundingBox())!.height / 2 + 1);
    const selectedX = () => page.locator('.photo-drawing-selection rect').evaluateAll(els => els.map(e => Number(e.getAttribute('x'))));
    const movedX = await page.locator('.photo-drawing-selection rect').evaluate(el =>
      Number(el.getAttribute('x')) + Number(el.getAttribute('width')));
    assert.ok(movedX <= 800 && movedX > 790);
    await button('Undo').click();
    await button('Select multiple').click();
    await button('Line 1').click(); await button('Line 2').click();
    assert.equal(await page.locator('.photo-drawing-selection rect').count(), 1);
    const original = await selectedX();
    await button('Nudge Right').click();
    assert.deepEqual(await selectedX(), original.map(x => x + 1));
    await button('Nudge step').click(); await button('Nudge Down').click();
    const ys = () => page.locator('.photo-drawing-selection rect').evaluateAll(els => els.map(e => Number(e.getAttribute('y'))));
    const down = await ys(); assert.ok(down.every(y => y === 89));
    await canvas.focus(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Shift+ArrowUp');
    assert.ok((await ys()).every(y => y === 79));
    await button('Undo').click(); await button('Undo').click(); await button('Undo').click(); await button('Undo').click();
    await button('Select multiple').click();
    await button('Cursor').focus(); await page.keyboard.press('ArrowRight');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Pencil');
    await button('Line 2').click(); await canvas.focus();
    for (let i = 0; i < 60; i++) await page.keyboard.press('Shift+ArrowRight');
    assert.equal(await button('Undo').isEnabled(), true);
    await page.keyboard.press('Shift+ArrowRight');
    for (let i = 0; i < 44; i++) await button('Undo').click();
    await button('Move Line 1 up').click();
    await button('Hide Line 2').click(); await button('Show Line 2').click();
    await button('Delete Line 2').click(); await button('Undo').click();
    await button('Background colour').click();
    await page.getByRole('slider', { name: 'Background opacity' }).fill('0');
    await button('Close colour picker').click();
    await button('Save drawing').click();
    await page.getByText('Drawing saved.', { exact: true }).waitFor();
    assert.deepEqual(saved.marks.map((m: any) => m.id), [2, 1]);
    assert.equal(saved.marks[1].points[0].x, 100);
    assert.equal(saved.marks[0].points[0].x, 300);
    assert.equal(saved.background.opacity, 0);
    await button('Line 1').click();
    assert.equal(await page.locator('.photo-drawing-selection rect').count(), 1);
    const download = page.waitForEvent('download'); await button('Take screenshot').click();
    const chunks: Buffer[] = [];
    for await (const chunk of await (await download).createReadStream()) chunks.push(Buffer.from(chunk));
    const pixels = await page.evaluate(async url => {
      const image = await createImageBitmap(await (await fetch(url)).blob());
      const c = document.createElement('canvas'); c.width = image.width; c.height = image.height;
      const ctx = c.getContext('2d')!; ctx.drawImage(image, 0, 0);
      return { corner: Array.from(ctx.getImageData(0, 0, 1, 1).data),
        photo: Array.from(ctx.getImageData(Math.floor(c.width / 2), Math.floor(c.height / 2), 1, 1).data) };
    }, 'data:image/png;base64,' + Buffer.concat(chunks).toString('base64'));
    assert.equal(pixels.corner[3], 0);
    assert.deepEqual(pixels.photo, [36, 104, 172, 255]);
    await button('Layers').click(); assert.equal(await panel.count(), 0);
    await button('Cursor').click(); assert.equal(await page.locator('.photo-drawing-banner').count(), 0);
    console.log(width, 'panel, selection, group movement, nudge undo, opacity and capture passed');
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
