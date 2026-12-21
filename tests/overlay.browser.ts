import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const piece = { slug: 'test-piece', title: 'Test piece', description: '', artist: { slug: 'artist', name: 'Artist' },
  updatedAt: '', thumbnailUrl: null, version: { versionNumber: 1, htmlCode: '<meta name="augmentrart:download" content="on"><p>Art</p>', cssCode: '', generatedCode: '' } };
const server = await createServer({
  configFile: false, server: { host: '127.0.0.1', port: 4198, strictPort: true },
  resolve: { alias: { '@clerk/react': fileURLToPath(new URL('./overlay.clerk.ts', import.meta.url)) } },
  plugins: [{ name: 'overlay-fixture', configureServer(vite) {
    vite.middlewares.use((req, res, next) => {
      const url = req.url ?? '';
      if (url.startsWith('/api/')) {
        res.setHeader('Content-Type', 'application/json');
        if (req.method === 'HEAD') { res.setHeader('Content-Length', '100'); res.end(); return; }
        const data = url.startsWith('/api/editor/') ? { piece: { status: 'active' }, version: piece.version }
          : url.startsWith('/api/pieces/') ? { piece }
          : url.startsWith('/api/pieces?') ? { pieces: [piece], total: 1 } : {};
        res.end(JSON.stringify(data)); return;
      }
      if (url.startsWith('/room-fixture') || url.startsWith('/piece-fixture')) {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/overlay.mount.tsx"></script></body></html>'); return;
      }
      next();
    });
  }}]
});
await server.listen();
const browser = await chromium.launch();
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    const btn = (name: string) => page.getByRole('button', { name, exact: true });
    await page.goto('http://127.0.0.1:4198/room-fixture');
    const before = await page.locator('.room-scene').boundingBox();
    await btn('Expand view').click();
    await page.waitForFunction(() => !!document.fullscreenElement || !!document.querySelector('.room-scene--expanded'));
    const after = await page.locator('.room-scene').boundingBox();
    assert.ok(before && after);
    const native = await page.evaluate(() => Boolean(document.fullscreenElement));
    await btn('Expand view').click();
    await page.waitForFunction(() => !document.fullscreenElement && !document.querySelector('.room-scene--expanded'));
    await page.locator('.room-scene').evaluate(el => Object.defineProperty(el, 'requestFullscreen', { value: undefined, configurable: true }));
    await btn('Expand view').click();
    assert.equal(await page.locator('.room-scene--expanded').count(), 1);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.room-scene--expanded').count(), 0);
    await btn('Piece controls').click();
    await btn('Hand gesture guide').click();
    assert.equal(await page.getByRole('dialog').count(), 1);
    await btn('Close guide').click();
    await btn('Camera').click();
    await btn('Close Camera').click();
    await btn('Download collection ZIP').click();
    await btn('Close Download').click();
    await btn('View slideshow').click();
    await btn('Close artwork').click();
    if (await btn('Sound').count()) await btn('Sound').click();
    await btn('Expand view').click();
    await page.keyboard.press('Escape');
    if (await page.evaluate(() => !!document.fullscreenElement)) await btn('Expand view').click();
    for (const name of ['Take screenshot', 'Turn left', 'Turn right', 'Reset view', 'Forward', 'Left', 'Right', 'Back', 'Float up', 'Float down']) {
      await btn(name).click();
    }
    await page.keyboard.press('ArrowUp');
    await page.goto('http://127.0.0.1:4198/piece-fixture?form=immersive');
    await btn('Piece controls').click();
    await btn('Hand gesture guide').click();
    assert.equal(await page.getByRole('dialog').count(), 1);
    await btn('Close guide').click();
    await btn('View slideshow').click();
    await btn('Close artwork').click();
    await btn('Download menu').click();
    await btn('Close Download').click();
    for (const name of ['Take screenshot', 'Turn left', 'Turn right', 'Reset view', 'Forward', 'Left', 'Right', 'Back', 'Float up', 'Float down']) await btn(name).click();
    await page.locator('.immersive-gallery').focus();
    const transform = () => page.locator('.gallery-room').evaluate(el => (el as HTMLElement).style.transform);
    const start = await transform();
    await page.keyboard.press('ArrowUp');
    const keyboard = await transform();
    assert.notEqual(keyboard, start);
    await btn('Forward').click();
    assert.notEqual(await transform(), keyboard);
    if (await page.evaluate(() => !!document.fullscreenElement)) await btn('Expand view').click();
    await page.clock.install();
    const float = await btn('Float up').boundingBox();
    assert.ok(float);
    await page.mouse.move(float.x + float.width / 2, float.y + float.height / 2);
    const floatStart = await transform();
    await page.mouse.down();
    await page.clock.runFor(700);
    const floatHeld = await transform();
    assert.notEqual(floatHeld, floatStart);
    await page.mouse.up();
    await page.clock.runFor(700);
    assert.equal(await transform(), floatHeld);
    console.log(`${width}px room native fullscreen=${native}, bounds ${before.width}x${before.height} to ${after.width}x${after.height}; fallback and Escape passed; piece and room pointer controls passed`);
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
