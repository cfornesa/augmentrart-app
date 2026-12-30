import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { Pool } from 'pg';
import { setupDatabase } from '../src/server/db/setup.js';
import { seedDrawingFixture } from './photoDrawingFixture.js';
import { PostgresPhotoDrawingStore, type DrawingSave } from '../src/server/db/photoDrawingStore.js';


assert.ok(process.env.DATABASE_URL);
await setupDatabase();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const fixture = await seedDrawingFixture(pool);
await pool.query('UPDATE pieces SET slug=$1 WHERE id=$2', ['fixture', fixture.piece]);
const store = new PostgresPhotoDrawingStore(pool);
const browser = await chromium.launch();
const maker = await browser.newPage();
const image = await maker.evaluate(() => {
  const c = document.createElement('canvas'); c.width = 800; c.height = 625;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ff0000'; ctx.fillRect(50, 50, 100, 80);
  return c.toDataURL().split(',')[1]!;
});
const photo = await maker.evaluate(() => {
  const c = document.createElement('canvas'); c.width = 800; c.height = 625;
  const ctx = c.getContext('2d')!; ctx.fillStyle = '#0000ff'; ctx.fillRect(0,0,800,625);
  return c.toDataURL().split(',')[1]!;
});
await maker.close();
const mark = (id: number, y: number) => ({ id, kind: 'line' as const, points: [{x: 220,y},{x: 500,y}], colour: '#ff0000', width: 30, hidden: false, erase: [] });
assert.equal(await store.save('fixture', fixture.owner, 0, {
  png: Buffer.from(image, 'base64'), base: Buffer.from(image, 'base64'),
  marks: [mark(1, 250), mark(2, 250)], baseErase: [], baseHidden: false,
  background: { colour: '#ffffff', opacity: 100 }
}, fixture.file), 'saved');
const photoBytes = Buffer.from(photo, 'base64');
const server = await createServer({
  configFile: false,
  define: { 'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify('fixture') },
  resolve: { alias: { '@clerk/react': fileURLToPath(new URL('./overlay.clerk.ts', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 4219, strictPort: true },
  plugins: [{ name: 'photo-drag-fixture',
    transform(code, id) {
      if (id.endsWith('/photoSurfaceSave.mount.tsx')) return code.replaceAll("'a'.repeat(32)", "'1'.repeat(32)");
    },
    configureServer(vite) {
    vite.middlewares.use((req, res, next) => {
      if (req.url?.split('?')[0] === '/fixture') {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><html><head><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/photoCaptureNotices.mount.tsx"></script></body></html>');
      } else if (req.url?.startsWith('/files/')) {
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.end(photoBytes);
      } else if (req.url === '/api/photo/pieces/fixture/drawing') {
        void (async () => {
          res.setHeader('Content-Type', 'application/json');
          if (req.method === 'POST') {
            const chunks: Buffer[] = []; for await (const chunk of req) chunks.push(Buffer.from(chunk));
            const body = JSON.parse(Buffer.concat(chunks).toString()) as Omit<DrawingSave, 'png' | 'base'> & { png: string; base: string };
            const result = await store.save('fixture', fixture.owner, Number(req.headers['x-drawing-revision']),
              { ...body, png: Buffer.from(body.png, 'base64'), base: body.base === 'keep' || body.base === 'none' ? body.base : Buffer.from(body.base, 'base64') }, fixture.file);
            if (result !== 'saved') { res.statusCode = 409; res.end('{}'); return; }
            const saved = (await store.read('fixture', fixture.owner))!;
            res.end(JSON.stringify({ revision: saved.revision }));
          } else {
            const d = (await store.read('fixture', fixture.owner))!;
            res.end(JSON.stringify({ ...d, ...(req.headers.referer?.includes('local=1') ? {canSave:false, revision:0} : {}), png: d.png?.toString('base64') ?? null, base: d.base?.toString('base64') ?? null }));
          }
        })().catch(error => { console.error(error); res.statusCode = 500; res.end('{}'); });
      } else next();
    });
  }}],
});
try {
  await server.listen();
  for (const width of [375, 1280]) {
    if (width === 1280) {
      const revision = (await store.read('fixture', fixture.owner))!.revision;
      assert.equal(await store.save('fixture', fixture.owner, revision, {
        png: Buffer.from(image, 'base64'), base: Buffer.from(image, 'base64'),
        marks: [mark(1, 250), mark(2, 250)], baseErase: [], baseHidden: false,
        background: { colour: '#ffffff', opacity: 100 }
      }, fixture.file), 'saved');
    }
    const context = await browser.newContext({ viewport: { width, height: 1000 }, hasTouch: true, acceptDownloads: true });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const canvas = page.locator('.photo-drawing-canvas');
    async function drag(from: string, to: string, touch: boolean, upper = false) {
      const a = (await button(from).boundingBox())!, b = (await (to === 'root' ? page.locator('[data-layer-root]') : button(to)).boundingBox())!;
      const start = { x: a.x + a.width / 2, y: a.y + a.height / 2 };
      const end = { x: b.x + b.width / 2, y: upper ? b.y + 2 : b.y + b.height / 2 };
      if (touch) {
        const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) =>
          cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{x,y}] });
        await send('touchStart', start.x, start.y);
        for (let n = 1; n <= 8; n++) await send('touchMove', start.x + (end.x-start.x)*n/8, start.y + (end.y-start.y)*n/8);
        await send('touchEnd', end.x, end.y);
      } else {
        await page.mouse.move(start.x, start.y); await page.mouse.down();
        await page.mouse.move(end.x, end.y, { steps: 8 }); await page.mouse.up();
      }
    }
    const pixel = (x: number, y: number) => canvas.evaluate((el: HTMLCanvasElement, p) =>
      Array.from(el.getContext('2d')!.getImageData(p.x,p.y,1,1).data), {x,y});
    async function opacity(name: string, value: string) {
      await button('Layer opacity ' + name).click();
      await page.getByRole('slider', { name: 'Layer opacity value ' + name }).fill(value);
      await button('Close layer opacity').click();
    }
    async function save() {
      await button('Save drawing').click();
      await page.getByText('Drawing saved.', { exact: true }).waitFor();
    }
    async function screenshotPixel(x: number, y: number) {
      await page.waitForTimeout(400);
      const pending = page.waitForEvent('download', {timeout: 15000}).catch(async error => { console.error('Capture state', await page.locator('body').innerText()); throw error; });
      await button('Take screenshot').click();
      const chunks: Buffer[] = [];
      for await (const chunk of await (await pending).createReadStream()) chunks.push(Buffer.from(chunk));
      const ink = (await canvas.boundingBox())!, frame = (await page.locator('iframe').boundingBox())!;
      const nx = (ink.x + ink.width * x / 800 - frame.x) / frame.width;
      const ny = (ink.y + ink.height * y / 625 - frame.y) / frame.height;
      return page.evaluate(async ({data,x,y}) => {
        const image = await createImageBitmap(await (await fetch(data)).blob());
        const c = document.createElement('canvas'); c.width=image.width; c.height=image.height;
        const ctx=c.getContext('2d')!; ctx.drawImage(image,0,0);
        return Array.from(ctx.getImageData(Math.round(c.width*x),Math.round(c.height*y),1,1).data);
      }, { data: 'data:image/png;base64,' + Buffer.concat(chunks).toString('base64'), x: nx,y: ny });
    }
    function strength(p: number[], screenshot = false) {
      assert.ok(Math.abs((screenshot ? p[0]! : p[0]! * p[3]! / 255) - 102) <= 7, JSON.stringify(p));
      if (!screenshot) assert.ok(Math.abs(p[3]! - 102) <= 7, JSON.stringify(p));
    }
    await page.goto('http://127.0.0.1:4219/fixture');
    await button('Save drawing').waitFor();
    await page.waitForFunction(() => !document.querySelector<HTMLButtonElement>('[aria-label="Save drawing"]')?.disabled);
    await button('Layers').click();
    if (width === 375 && process.env.PHOTO_EVIDENCE)
      await page.locator('.photo-layers').screenshot({path: process.env.PHOTO_EVIDENCE + '/photo-panel-after-375.png'});
    // Legacy records omit opacity.
    for (const name of ['Line 1','Line 2','Earlier drawing']) {
      await button('Layer opacity ' + name).click();
      assert.equal(await page.getByRole('slider', { name: 'Layer opacity value ' + name }).inputValue(), '100');
      await button('Close layer opacity').click();
    }
    await opacity('Line 2','40');
    // Hide the other overlapping line so the shape can be measured independently.
    await page.locator('[data-layer-id="1"]').getByRole('button', { name: 'Hide layer' }).click();
    strength(await pixel(350,250)); strength(await screenshotPixel(350,250), true);
    await opacity('Earlier drawing','40');
    strength(await pixel(80,80)); strength(await screenshotPixel(80,80), true);
    await button('New folder').click();
    await drag('Line 2','Folder', false);
    await drag('Line 1','Folder', true);
    await page.getByRole('button', { name: 'Show layer' }).click();
    await opacity('Line 2','100');
    await opacity('Folder','40');
    strength(await pixel(350,250)); strength(await screenshotPixel(350,250), true);
    await save();
    await page.reload();
    await button('Layers').click();
    strength(await pixel(350,250)); strength(await pixel(80,80));
    for (const touch of [false,true]) {
      await drag('Line 1','root', touch);
      assert.equal(await page.locator('.photo-folder-members [data-layer-id="1"]').count(),0);
      await drag('Line 1','Folder', touch);
      assert.equal(await page.locator('.photo-folder-members [data-layer-id="1"]').count(),1);
      await save(); await page.reload(); await button('Layers').click();
      assert.equal(await page.locator('.photo-folder-members [data-layer-id="1"]').count(),1);
    }
    const beforeKeys = await page.locator('[data-layer-id]').evaluateAll(es => es.map(e => e.getAttribute('data-layer-id')));
    const second = page.locator('.photo-folder-members .photo-layer-select').nth(1);
    await second.focus(); await page.keyboard.press('ArrowUp');
    const up = await page.locator('[data-layer-id]').evaluateAll(es => es.map(e => e.getAttribute('data-layer-id')));
    assert.notDeepEqual(up, beforeKeys);
    await page.locator('.photo-folder-members .photo-layer-select').first().focus();
    await page.keyboard.press('ArrowDown');
    assert.deepEqual(await page.locator('[data-layer-id]').evaluateAll(es => es.map(e => e.getAttribute('data-layer-id'))), beforeKeys);
    await drag('Folder','Earlier drawing',true,false);
    await save(); await page.reload(); await button('Layers').click();
    assert.ok((await store.read('fixture',fixture.owner))?.rootOrder?.includes('folder-1'));

    assert.equal(await button('Move Line 1 up').count(), 0);
    assert.equal(await button('Move Line 1 down').count(), 0);
    // A device-only save uses the same record and survives a cold reload.
    await page.goto('http://127.0.0.1:4219/fixture?local=1');
    await button('Layers').click(); await opacity('Earlier drawing','40');
    await button('Save drawing').click();
    await page.getByText('Saved on this device only.').waitFor();
    await page.reload(); await button('Layers').click();
    strength(await pixel(80,80));
    console.log(width, 'opacity pixels and screenshot, legacy defaults, mouse and CDP touch, folder, keyboard and cold reload passed');
    await context.close();
  }
} finally { await browser.close(); await server.close(); await pool.end(); }
