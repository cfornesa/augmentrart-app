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
      } else await route.fulfill({ json: saved ? { ...saved, owner: true, canSave: true, revision: 2, base: null } : { owner: true, canSave: true, revision: 1, png: null, base: null,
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
    const check = (name: string) => page.getByRole('checkbox', { name: 'Select ' + name });
    await check('Line 1').check(); await check('Line 2').check();
    assert.equal(await check('Line 1').isChecked(), true);
    assert.equal(await check('Line 2').isChecked(), true);
    await check('Line 1').uncheck();
    assert.equal(await check('Line 2').isChecked(), true);
    await page.mouse.click(...at(130, 80));
    assert.equal(await check('Line 1').isChecked(), true);
    assert.equal(await check('Line 2').isChecked(), false);
    await button('Line 2').click({ modifiers: ['Control'] });
    const original = await selectedX();
    await button('Move right').click();
    assert.deepEqual(await selectedX(), original.map(x => x + 1));
    await canvas.focus(); await page.keyboard.press('Shift+ArrowDown');
    const ys = () => page.locator('.photo-drawing-selection rect').evaluateAll(els => els.map(e => Number(e.getAttribute('y'))));
    assert.ok((await ys()).every(y => y === 89));
    await button('Undo').click(); await button('Undo').click();
    await button('Line 2').click();
    await button('Colour Line 2').click();
    await page.getByLabel('Colour value Line 2').fill('#00ff00');
    assert.equal(await page.getByLabel('Colour value Line 2').inputValue(), '#00ff00');
    await button('Close layer colour picker').click();
    await button('Undo').click();
    const dragRow = async (from: string, to: string, upper = true) => {
      const a = (await button(from).boundingBox())!, b = (await button(to).boundingBox())!;
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
      await page.mouse.down();
      await page.mouse.move(b.x + b.width / 2, b.y + (upper ? 2 : b.height - 2), { steps: 8 });
      await page.mouse.up();
    };
    await dragRow('Line 1', 'Line 2');
    assert.deepEqual(await page.locator('[data-layer-id]').evaluateAll(es => es.map(e => e.getAttribute('data-layer-id'))), ['1', '2']);
    await button('Line 1').focus(); await page.keyboard.press('ArrowDown');
    await button('Line 1').focus(); await page.keyboard.press('ArrowUp');
    await button('New folder').click();
    await dragRow('Line 1', 'Folder');
    await dragRow('Line 2', 'Folder');
    await button('Folder').click();
    assert.equal(await check('Line 1').isChecked(), true);
    assert.equal(await check('Line 2').isChecked(), true);
    await button('Layers').click();
    const beforeGroup = await selectedX();
    const a = at(130, 80), b = at(150, 100);
    await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move(...b, { steps: 8 }); await page.mouse.up();
    assert.ok((await selectedX())[0]! > beforeGroup[0]! + 10);
    await button('Undo').click();
    await button('Layers').click();
    await button('Save drawing').click();
    await page.getByText('Drawing saved.', { exact: true }).waitFor();
    assert.equal(saved.folders.length, 1);
    assert.ok(saved.marks.every((m: any) => m.folderId === saved.folders[0].id));
    await page.reload(); await button('Layers').click();
    await button('Folder').click();
    assert.equal(await check('Line 1').isChecked(), true);
    const root = (await page.locator('[data-layer-root]').boundingBox())!;
    const source = (await button('Line 1').boundingBox())!;
    await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
    await page.mouse.down(); await page.mouse.move(root.x + root.width / 2, root.y + root.height / 2, { steps: 8 }); await page.mouse.up();
    assert.equal(await page.locator('.photo-folder-members [data-layer-id="1"]').count(), 0);
    await button('Delete layer Folder').click();
    assert.equal(await check('Line 1').count(), 1);
    await button('Hide layer').first().click();
    await button('Show layer').click();
    await button('Background colour').click();
    await page.getByRole('slider', { name: 'Background opacity' }).fill('0');
    await button('Close colour picker').click();
    await button('Save drawing').click();
    await page.getByText('Drawing saved.', { exact: true }).waitFor();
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
