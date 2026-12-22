import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const piece = { slug: 'test-piece', title: 'Test piece', description: '', artist: { slug: 'artist', name: 'Artist' },
  updatedAt: '', thumbnailUrl: null, version: { versionNumber: 1, htmlCode: '<meta name="augmentrart:download" content="on"><p>Art</p>', cssCode: '', generatedCode: '' } };
async function expectFocus(page: import('@playwright/test').Page, name: string) {
  assert.equal(await page.getByRole('button', { name, exact: true }).evaluate(el => el === document.activeElement), true);
}
const chromeProof = process.argv.includes('--chrome-proof');
const server = await createServer({
  configFile: false, optimizeDeps: { exclude: ['@clerk/react'] }, server: { host: '127.0.0.1', port: 4198, strictPort: true },
  resolve: { alias: chromeProof ? { '@clerk/react': fileURLToPath(new URL('./overlay.mount.tsx', import.meta.url)) + '?clerk-stub' } : { '@clerk/react': fileURLToPath(new URL('./overlay.clerk.ts', import.meta.url)) } },
  plugins: [{ name: 'overlay-fixture',
    load(id) {
      if (id.endsWith('overlay.mount.tsx?clerk-stub')) return `
        const token = async () => 'fixture';
        export const useAuth = () => ({ isSignedIn: true, getToken: token });
        export const useUser = () => ({ isLoaded: true, isSignedIn: true, user: null });
        export const useClerk = () => ({});
        export const ClerkProvider = () => null, Show = () => null, SignIn = () => null, SignUp = () => null, UserProfile = () => null;
      `;
    },
    configureServer(vite) {
    vite.middlewares.use((req, res, next) => {
      const url = req.url ?? '';
      if (url.startsWith('/api/')) {
        res.setHeader('Content-Type', 'application/json');
        if (req.method === 'HEAD') { res.setHeader('Content-Length', '100'); res.end(); return; }
        const parts = { code: 1, media: 0, chrome: 0, model: 0, engine: 0, trackingEngine: 0, loader: 0, wasm: 0, handModel: 0 };
        const data = chromeProof && url.includes('/atmosphere/') ? { atmosphere: { source: 'file', fileId: '00000000000000000000000000000000', mic: false } }
          : chromeProof && url.startsWith('/api/pieces?') ? { pieces: [{ ...piece, thumbnailUrl: '/src/web/augmentrart-monogram.svg' }], total: 1 }
          : chromeProof && url.startsWith('/api/pieces/') ? { piece: { ...piece, thumbnailUrl: '/src/web/augmentrart-monogram.svg' } }
          : url.includes('/estimate') ? { regular: parts, immersive: parts, regularBinding: null, immersiveBinding: null }
          : url.startsWith('/api/editor/') ? { piece: { status: 'active' }, version: piece.version }
          : url.startsWith('/api/pieces/') ? { piece }
          : url.startsWith('/api/pieces?') ? { pieces: [piece], total: 1 } : {};
        res.end(JSON.stringify(data)); return;
      }
      if (url.startsWith('/room-fixture') || url.startsWith('/piece-fixture') || url.startsWith('/chrome-fixture')) {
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
  if (chromeProof) {
    const base = 'http://127.0.0.1:4198';
    for (const width of [375, 768, 1280, 1920]) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      for (const route of ['/view/test-piece', '/room/image/test-piece', '/chrome-fixture']) {
        await page.goto(base + route);
        await page.locator('.chrome-home').waitFor();
        const edges = await page.evaluate(() => {
          const home = document.querySelector('.chrome-home')!.getBoundingClientRect();
          const toggle = document.querySelector('.chrome-toggle')!.getBoundingClientRect();
          const links = document.querySelectorAll('.chrome-menu > a');
          const right = innerWidth < 860 ? toggle : links[links.length - 1]!.getBoundingClientRect();
          return [home.left, document.documentElement.clientWidth - right.right];
        });
        assert.deepEqual(edges, [0, 0], route + ' at ' + width);
      }
      for (const route of ['/view/test-piece', '/room/image/test-piece', '/room', '/artist/artist/wall']) {
        await page.setContent('<iframe src="' + base + route + '"></iframe>');
        const frame = page.frames().at(-1)!;
        await frame.waitForLoadState();
        assert.equal(await frame.locator('.chrome-header').count(), 0, 'embedded ' + route);
      }
      await page.goto(base + '/room/image/test-piece?embed=1');
      await page.locator('.image-room__scene').waitFor();
      assert.equal(await page.locator('.chrome-header').count(), 0);
      await page.goto(base + '/chrome-fixture');
      const button = (name: string) => page.getByRole('button', { name, exact: true });
      await button('Open exhibit').click();
      const dialog = page.getByRole('dialog', { name: 'Artwork full view' });
      assert.equal(await dialog.locator('.chrome-header').count(), 1);
      assert.equal(await page.locator('.chrome-header:visible').count(), 1);
      await expectFocus(page, 'Close artwork');
      await page.keyboard.press('Tab');
      assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)));
      if (width < 860) {
        await dialog.getByRole('button', { name: 'Menu' }).click();
        await page.keyboard.press('Escape');
        assert.equal(await dialog.getByRole('button', { name: 'Menu' }).getAttribute('aria-expanded'), 'false');
        assert.equal(await dialog.count(), 1);
      }
      await dialog.getByRole('button', { name: 'Next' }).click();
      await dialog.getByRole('button', { name: 'Previous' }).click();
      await dialog.getByRole('button', { name: 'Expand view' }).click();
      await page.waitForFunction(() => !!document.fullscreenElement || !!document.querySelector('.full-art-overlay--fullscreen'));
      assert.equal(await page.locator('.chrome-header:visible').count(), 0);
      await dialog.getByRole('button', { name: 'Expand view' }).click();
      await dialog.evaluate(el => Object.defineProperty(el, 'requestFullscreen', { value: undefined, configurable: true }));
      await dialog.getByRole('button', { name: 'Expand view' }).click();
      await page.locator('.full-art-overlay--fullscreen').waitFor();
      assert.equal(await page.locator('.chrome-header:visible').count(), 0);
      await page.keyboard.press('Escape');
      await page.locator('.full-art-overlay--fullscreen').waitFor({ state: 'detached' });
      await dialog.getByRole('button', { name: 'Close artwork' }).click();
      await button('Open exhibit').click();
      await page.keyboard.press('Escape');
      assert.equal(await dialog.count(), 0);
      const spacing = () => page.evaluate(() => {
        const a = document.querySelector('.room-atmosphere-settings')!;
        const h = document.querySelector('.admin > h1')!;
        const ac = getComputedStyle(a), hc = getComputedStyle(h);
        return [ac.marginTop, ac.paddingTop, hc.marginTop];
      });
      await page.goto(base + '/chrome-fixture');
      if (width === 1280) {
        await page.locator('.room-atmosphere-settings').waitFor();
        const values = await spacing();
        assert.deepEqual(values, ['16px', '16px', '24px']);
        console.log(width, 'spacing', values);
      }
      const switches = page.locator('.room-atmosphere-settings [role="switch"]');
      await page.locator('.room-atmosphere-settings summary').click();
      await switches.first().click();
      await switches.nth(7).waitFor();
      await page.waitForFunction(() => !document.querySelector<HTMLFieldSetElement>('.room-atmosphere-settings fieldset')?.disabled);
      assert.equal(await switches.count(), 8);
      await switches.first().focus();
      await page.keyboard.press('Space');
      await switches.nth(1).waitFor({ state: 'detached' });
      assert.equal(await switches.count(), 1);
      await page.locator('.account-toggle [role="switch"]').first().waitFor();
      assert.equal(await page.locator('.account-toggle [role="switch"]').count(), 2);
      assert.equal(await page.locator('[data-fixture-download] [role="switch"]').count(), 4);
      assert.equal(await page.locator('.room-atmosphere-settings input[type="checkbox"], .account-page input[type="checkbox"], [data-fixture-download] input[type="checkbox"]').count(), 0);
      const choice = page.locator('[data-fixture-download] [role="switch"]').first();
      await choice.focus(); await page.keyboard.press('Space');
      assert.equal(await choice.getAttribute('aria-checked'), 'false');
      console.log(width, 'edges 0/0; embedded, overlay close/Escape/focus/Prev/Next/fullscreen and switches passed');
      await page.close();
    }
    const page = await browser.newPage({ viewport: { width: 740, height: 360 } });
    await page.goto(base + '/chrome-fixture');
    await page.locator('.room-atmosphere-settings').waitFor();
    const measure = () => page.evaluate(() => ['.room-atmosphere-settings', '.admin > h1'].map(sel => {
      const s = getComputedStyle(document.querySelector(sel)!);
      return [s.marginTop, s.marginRight, s.paddingTop, s.paddingRight];
    }));
    const actual = await measure();
    const baseline = execFileSync('git', ['show', 'origin/main:src/web/styles.css'], { encoding: 'utf8' });
    await page.locator('link[rel="stylesheet"]').evaluateAll(links => links.forEach(link => link.remove()));
    await page.addStyleTag({ content: baseline });
    assert.deepEqual(actual, await measure());
    console.log('740x360 spacing matches pinned CSS', actual);
    await page.close();
  } else for (const width of [375, 1280]) {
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
    await btn('Camera controls').click();
    await btn('Close Camera').click();
    await btn('Download collection ZIP').click();
    await btn('Close Download').click();
    await btn('View slideshow').click();
    const offsets = await page.locator('.full-art-header .scheme-icon-button').evaluateAll(buttons => buttons.map(button => {
      const a = button.getBoundingClientRect(), b = button.querySelector('svg, .scheme-icon')!.getBoundingClientRect();
      return Math.max(Math.abs(a.x + a.width / 2 - b.x - b.width / 2), Math.abs(a.y + a.height / 2 - b.y - b.height / 2));
    }));
    assert.ok(offsets.length > 0 && offsets.every(n => n <= 1), String(offsets));
    console.log(width, 'exhibit icon offsets px', offsets);
    await btn('Close artwork').click();
    if (await btn('Sound').count()) await btn('Sound').click();
    await btn('Expand view').click();
    await page.keyboard.press('Escape');
    if (await page.evaluate(() => !!document.fullscreenElement)) await btn('Expand view').click();
    for (const name of ['Take screenshot', 'Turn left', 'Turn right', 'Reset view', 'Forward', 'Left', 'Right', 'Back', 'Float up', 'Float down']) {
      await btn(name).click();
    }
    const roomTransform = () => page.locator('.room-world').evaluate(el => (el as HTMLElement).style.transform);
    const yaw = (value: string) => Number(/rotateY\(([-.\d]+)deg\)/.exec(value)?.[1]);
    await btn('Reset view').click();
    await btn('Turn right').click();
    assert.equal(yaw(await roomTransform()), 5);
    const turn = await btn('Turn right').boundingBox();
    assert.ok(turn);
    await page.mouse.move(turn.x + turn.width / 2, turn.y + turn.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(2000);
    await page.mouse.up();
    const heldYaw = yaw(await roomTransform());
    assert.ok(heldYaw >= 100 && heldYaw <= 125, String(heldYaw));
    const released = await roomTransform();
    await page.waitForTimeout(200);
    assert.equal(await roomTransform(), released);
    await btn('Turn right').focus();
    await page.keyboard.down('Space');
    await page.waitForTimeout(2000);
    await page.keyboard.up('Space');
    assert.ok(yaw(await roomTransform()) > 180);
    console.log(width, 'room tap 5°, held', heldYaw - 5, '°, past 180°', yaw(await roomTransform()));
    await btn('Reset view').click();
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
    await btn('Reset view').click();
    await btn('Turn right').click();
    assert.equal(yaw(await transform()), 5);
    const pieceTurn = await btn('Turn right').boundingBox();
    assert.ok(pieceTurn);
    await page.mouse.move(pieceTurn.x + pieceTurn.width / 2, pieceTurn.y + pieceTurn.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(2000);
    await page.mouse.up();
    assert.equal(yaw(await transform()), 45);
    console.log(width, 'gallery tap 5°, held to 45° limit; image retains 55° limit');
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
