import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';

const server = await createServer({
  configFile: false,
  define: { 'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify('fixture') },
  resolve: { alias: { '@clerk/react': fileURLToPath(new URL('./overlay.clerk.ts', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 4219, strictPort: true },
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
    const seedPage = await browser.newPage();
    const seed = await seedPage.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 800; c.height = 625;
      const ctx = c.getContext('2d')!; ctx.fillStyle = '#ff0000'; ctx.fillRect(550, 450, 50, 50);
      return c.toDataURL('image/png').split(',')[1]!;
    });
    await seedPage.close();
    let drawing: Record<string, unknown> = { png: seed, base: seed, marks: [], baseErase: [], baseHidden: false,
      background: { colour: '#ffffff', opacity: 100 } }, revision = 1;
    await page.route('**/api/photo/pieces/fixture/drawing', async route => {
      if (route.request().method() === 'POST') {
        const saved = route.request().postDataJSON() as Record<string, unknown>;
        drawing = { ...saved, base: saved.base === 'keep' ? drawing.base : saved.base === 'none' ? null : saved.base };
        await route.fulfill({ json: { revision: ++revision } });
      } else await route.fulfill({ json: { owner: true, canSave: true, revision, ...drawing } });
    });
    await page.goto('http://127.0.0.1:4219/fixture');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const canvas = page.locator('.photo-drawing-canvas');
    await button('Save drawing').waitFor();
    await page.waitForFunction(() => {
      const c = document.querySelector<HTMLCanvasElement>('.photo-drawing-canvas');
      return Boolean(c && c.getContext('2d')!.getImageData(575, 475, 1, 1).data[0] === 255);
    });
    const b = (await canvas.boundingBox())!;
    const pos = (x: number, y: number) => ({ x: b.x + b.width * x, y: b.y + b.height * y });
    async function drag(x: number, y: number, xx: number, yy: number) {
      const a = pos(x, y), z = pos(xx, yy);
      await page.mouse.move(a.x, a.y); await page.mouse.down();
      await page.mouse.move(z.x, z.y, { steps: 8 }); await page.mouse.up();
    }
    async function black(x: number, y: number) {
      return canvas.evaluate((el, p) => {
        const c = el as HTMLCanvasElement, ctx = c.getContext('2d')!;
        const data = ctx.getImageData(Math.round(c.width*p.x)-3, Math.round(c.height*p.y)-3, 7, 7).data;
        for (let i=0; i<data.length; i+=4) if (data[i]! < 30 && data[i+1]! < 30 && data[i+2]! < 30 && data[i+3]! > 100) return true;
        return false;
      }, { x, y });
    }
    assert.equal(await page.getByRole('group', { name: 'Drawing tool' }).getByRole('button').first().getAttribute('aria-label'), 'Cursor');
    assert.equal(await button('Undo').isDisabled(), true);
    await button('Rectangle').click(); await drag(.15,.2,.35,.4);
    assert.equal(await black(.25,.2), true);
    assert.equal(await button('Cursor').getAttribute('aria-pressed'), 'true');
    const click = pos(.25,.2); await page.mouse.click(click.x, click.y);
    const selection = page.locator('.photo-drawing-selection rect');
    await selection.waitFor();
    assert.equal(await selection.evaluate(el => getComputedStyle(el).animationName), 'photo-selection-march');
    await drag(.25,.2,.45,.35);
    assert.equal(await black(.45,.35), true);
    assert.equal(await black(.25,.2), false);
    await button('Undo').click();
    assert.equal(await black(.25,.2), true); assert.equal(await black(.45,.35), false);
    await button('Undo').click(); assert.equal(await black(.25,.2), false);
    await button('Redo').click(); assert.equal(await black(.25,.2), true);
    await button('Redo').click(); assert.equal(await black(.45,.35), true);
    await button('Pencil').click(); await drag(.2,.65,.4,.65);
    await button('Cursor').click();
    const free = pos(.3,.65); await page.mouse.click(free.x, free.y);
    await selection.waitFor();
    await drag(.3,.65,.4,.72);
    assert.equal(await black(.4,.72), true);
    await button('Eraser').click(); await drag(.35,.72,.45,.72);
    assert.equal(await black(.4,.72), false);
    await button('Undo').click(); assert.equal(await black(.4,.72), true);
    await button('Redo').click(); assert.equal(await black(.4,.72), false);
    await button('Cursor').click();
    const base = pos(575/800, 475/625); await page.mouse.click(base.x, base.y);
    assert.equal(await selection.count(), 1);
    await button('Save drawing').click(); await page.getByText('Drawing saved.').waitFor();
    assert.ok(drawing.png !== seed);
    await page.reload();
    await button('Save drawing').waitFor();
    await page.waitForFunction(() => {
      const c = document.querySelector<HTMLCanvasElement>('.photo-drawing-canvas');
      return Boolean(c && c.getContext('2d')!.getImageData(360,219,1,1).data[3]! > 100);
    });
    assert.equal(await black(.45,.35), true);
    assert.equal(await button('Undo').isDisabled(), true);
    await button('Cursor').click(); const saved = pos(.45,.35); await page.mouse.click(saved.x,saved.y);
    await selection.waitFor();
    await page.close();
    console.log(width, 'rectangle, freehand, erase, history, base selection and saved pixels passed');
  }
} finally { await browser.close(); await server.close(); }
