import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';

const port = Number(process.env.SCHEME_TEST_PORT ?? 4197);
const server = await createServer({
  configFile: false,
  server: { host: '127.0.0.1', port, strictPort: true },
  plugins: [{
    name: 'scheme-test-page',
    configureServer(vite) {
      vite.middlewares.use((req, res, next) => {
        if (req.url !== '/scheme-test') return next();
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><html><head><link rel="stylesheet" href="/src/web/styles.css"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script type="module" src="/tests/scheme.mount.tsx"></script></body></html>');
      });
    },
  }],
});
await server.listen();
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
try {
  browser = await chromium.launch();
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.goto(`http://127.0.0.1:${port}/scheme-test`);
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    await button('View').waitFor();
    const left = await page.locator('.scheme-button-group--left').boundingBox();
    const right = await page.locator('.scheme-button-group--right').boundingBox();
    assert.ok(left && right && left.x + left.width <= right.x, 'groups do not overlap');
    for (const name of ['View', 'Screenshot', 'Expand', 'Download', 'Sound', 'Hand', 'Reset', 'Controls', 'Forward', 'Left', 'Right', 'Back']) {
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), name);
      const outline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
      assert.equal(outline, 'solid');
    }
    assert.equal(await button('Controls').locator('.scheme-icon-label').isVisible(), false);
    await button('Controls').focus();
    assert.equal(await button('Controls').locator('.scheme-icon-label').isVisible(), true);
    await page.keyboard.press('Enter');
    const panel = page.getByRole('complementary', { name: 'Piece controls' });
    assert.equal(await panel.isVisible(), true);
    const panelBox = await panel.boundingBox();
    const groupBox = await page.locator('.scheme-button-group--right').boundingBox();
    assert.ok(panelBox && groupBox && panelBox.y >= groupBox.y + groupBox.height, 'panel follows the wrapped group');
    await page.keyboard.press('Tab');
    assert.equal(await page.getByRole('checkbox', { name: 'Mute' }).evaluate((el) => el === document.activeElement), true);
    await page.keyboard.press('Escape');
    assert.equal(await panel.count(), 0);
    assert.equal(await button('Controls').evaluate((el) => el === document.activeElement), true);
    await button('Controls').click();
    await button('Controls').click();
    assert.equal(await panel.count(), 0);
    await button('Forward').focus();
    await page.keyboard.press('Space');
    assert.match(await page.locator('#events').innerText(), /start forward\|end forward/);
    const forward = await button('Forward').boundingBox();
    assert.ok(forward);
    await page.mouse.move(forward.x + 20, forward.y + 20);
    await page.mouse.down();
    await page.mouse.move(forward.x + forward.width + 10, forward.y + 20);
    await page.mouse.up();
    assert.match(await page.locator('#events').innerText(), /start forward\|end forward\|start forward\|end forward/);
    const zoom = page.getByRole('slider', { name: 'Zoom' });
    const track = await zoom.boundingBox();
    assert.ok(track);
    await page.mouse.click(track.x + track.width / 2, track.y + 15);
    assert.ok(Number(await zoom.inputValue()) > 0.8);
    const before = Number(await zoom.inputValue());
    await page.keyboard.press('ArrowDown');
    assert.ok(Number(await zoom.inputValue()) < before);
    assert.equal(await page.getByRole('status').innerText(), 'Ready');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await page.close();
    process.stdout.write(`${width}px passed\n`);
  }
} finally {
  await browser?.close();
  await server.close();
}
