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
  plugins: [{ name: 'photo-editor-corrections-fixture',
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
    const revision = (await store.read('fixture', fixture.owner))!.revision;
    assert.equal(await store.save('fixture', fixture.owner, revision, {
      png: Buffer.from(image, 'base64'), base: Buffer.from(image, 'base64'),
      marks: [mark(1, 250), mark(2, 250)], baseErase: [], baseHidden: false,
      folders: [], rootOrder: undefined, layerOrder: undefined,
      background: { colour: '#ffffff', opacity: 100 }
    }, fixture.file), 'saved');
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    await page.goto('http://127.0.0.1:4219/fixture');
    await button('Layers').click();
    await button('Rename Line 1').click();
    await page.getByRole('textbox', { name: 'Layer name' }).fill('Sun');
    await page.keyboard.press('Enter');
    await button('New folder').click();
    await button('Rename Folder').click();
    await page.getByRole('textbox', { name: 'Layer name' }).fill('Group');
    await page.keyboard.press('Tab');
    await button('Group').waitFor({timeout: 4000});
    await button('Rename Sun').click();
    await page.getByRole('textbox', { name: 'Layer name' }).fill('   ');
    await page.keyboard.press('Enter');
    assert.ok(await button('Sun').isVisible());
    assert.equal(await button('Rename Earlier drawing').count(), 0);
    const box = (await page.locator('.photo-layer-chip').first().boundingBox())!;
    const surface = (await button('Colour').boundingBox())!;
    assert.ok(Math.abs(box.width - box.height) <= 1, JSON.stringify(box));
    assert.equal(box.width, surface.width);
    assert.equal(box.height, surface.height);
    await button('Sun').click();
    await page.keyboard.press('Control+c');
    await page.keyboard.press('Control+v');
    assert.ok(await button('Sun').count() >= 2);
    const pasted = page.locator('[data-layer-id="3"]');
    assert.equal(await pasted.getByRole('checkbox').isChecked(), true);
    const savedPaste = page.waitForResponse(r => r.url().endsWith('/drawing') && r.request().method() === 'POST');
    await page.keyboard.press('Control+s');
    assert.equal((await savedPaste).status(), 200);
    const storedPaste = (await store.read('fixture', fixture.owner))!.marks.find(m => m.id === 3)!;
    assert.deepEqual(storedPaste.points[0], { x: 230, y: 260 });
    await page.keyboard.press('Control+z');
    assert.equal(await button('Sun').count(), 1);
    await page.keyboard.press('Control+Shift+z');
    assert.ok(await button('Sun').count() >= 2);
    await page.keyboard.press('Control+y');
    await page.keyboard.press('Control+z');
    await button('Earlier drawing').click();
    await page.keyboard.press('Control+c');
    await page.keyboard.press('Control+v');
    assert.ok(await page.getByRole('button', { name: /^Picture \d+$/ }).isVisible());
    await page.keyboard.press('Control+z');
    await button('Rename Sun').click();
    const input = page.getByRole('textbox', { name: 'Layer name' });
    await input.fill('unchanged');
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Control+c');
    await page.keyboard.press('Control+v');
    assert.equal(await input.inputValue(), 'unchanged');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+s');
    await page.getByText('Drawing saved.', { exact: true }).waitFor();
    await page.reload();
    await button('Layers').click();
    assert.ok(await button('Sun').isVisible());
    await button('Group').waitFor();
    await context.close();
    const local = await browser.newPage({ viewport: { width, height: 900 } });
    await local.goto('http://127.0.0.1:4219/fixture?local=1');
    const localButton = (name: string) => local.getByRole('button', { name, exact: true });
    await localButton('Layers').click();
    await localButton('Rename Sun').click();
    await local.getByRole('textbox', { name: 'Layer name' }).fill('Device');
    await local.keyboard.press('Enter');
    await localButton('Rename Group').click();
    await local.getByRole('textbox', { name: 'Layer name' }).fill('Device group');
    await local.keyboard.press('Enter');
    await local.keyboard.press('Control+s');
    await local.getByText('Saved on this device only.', { exact: true }).waitFor();
    await local.reload();
    await localButton('Layers').click();
    assert.ok(await localButton('Device').isVisible());
    await localButton('Device group').waitFor();
    await local.close();
    console.log('photoEditorCorrections passed at', width);
  }
} finally {
  await browser.close(); await server.close(); await pool.end();
}
