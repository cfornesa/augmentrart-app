import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, configFile: false });
await server.listen();
const browser = await chromium.launch();
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.addInitScript(() => {
      Object.defineProperty(window, 'DeviceOrientationEvent', { configurable: true, value: class extends Event {
        static async requestPermission() { return 'granted'; }
      } });
    });
    for (const kind of ['regular', 'three', 'aframe', 'gallery', 'interactive']) {
      await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
      await page.evaluate(async kind => {
        document.body.innerHTML = '<div id="root"></div>';
        document.body.style.height = '100vh'; document.getElementById('root').style.height = '100%';
        if (kind === 'aframe') window.DeviceOrientationEvent ||= class {};
        const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = '/src/web/styles.css'; document.head.append(link);
        history.replaceState(null, '', '?form=' + (kind === 'regular' ? 'regular' : 'immersive') + '&kind=' + kind);
        await import('/tests/engineMounts.browser.tsx');
      }, kind);
      const frame = page.frameLocator('iframe').first();
      await page.locator('iframe').first().waitFor();
      if (kind === 'aframe') {
        const handle = await page.locator('iframe').first().elementHandle();
        const child = await handle.contentFrame();
        await child.waitForFunction(() => Boolean(window.controls));
        await page.getByRole('button', { name: 'Gyroscope' }).click();
        await page.waitForTimeout(100);
        await page.evaluate(() => {
          const event = new Event('deviceorientation');
          Object.assign(event, { alpha: 0, beta: 90, gamma: 0 });
          window.dispatchEvent(event);
        });
        await page.evaluate(() => {
          const event = new Event('deviceorientation');
          Object.assign(event, { alpha: 30, beta: 90, gamma: 0 }); window.dispatchEvent(event);
        });
        await child.waitForFunction(() => Math.abs(window.controls?.yawObject.rotation.y + Math.PI / 6) < .001, null, { timeout: 3000 });
        assert.equal(await page.locator('iframe').first().getAttribute('sandbox'), 'allow-scripts');
      }
      if (kind === 'three') {
        const handle = await page.locator('iframe').first().elementHandle();
        const child = await handle.contentFrame();
        await child.locator('body').evaluate(() => window.dispatchEvent(new WheelEvent('wheel', { deltaY: -50, cancelable: true })));
        await child.waitForFunction(() => window.camera.fov < 60);
      }
      if (kind === 'gallery' || kind === 'interactive') {
        await page.getByRole('button', { name: kind === 'gallery' ? 'Open artwork full view' : 'Open interactive view' }).click();
        await page.getByRole('dialog', { name: 'Artwork full view' }).waitFor();
        if (kind === 'interactive') {
          const art = page.getByRole('dialog').frameLocator('iframe').locator('#art');
          await art.click(); assert.equal(await art.textContent(), '1');
        }
        await page.getByRole('button', { name: 'Close artwork' }).click();
        await page.getByRole('button', { name: kind === 'gallery' ? 'Open artwork full view' : 'Open interactive view' }).click();
        await page.keyboard.press('Escape');
        await page.getByRole('dialog').waitFor({ state: 'hidden' });
      }
      console.log(width + ' ' + kind + ' passed');
    }
    await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
    await page.evaluate(async () => {
      const { buildPieceDocument } = await import('/src/core/pieceDocument.ts');
      document.body.innerHTML = '';
      for (const marker of ['<a-scene></a-scene>', 'THREE.Scene', '<canvas></canvas>', '<svg></svg>']) {
        const frame = document.createElement('iframe');
        frame.setAttribute('sandbox', 'allow-scripts');
        frame.srcdoc = buildPieceDocument({ title: 'Animation', approachAnimation: true, version: {
          htmlCode: '<div class="animated"></div>', cssCode: '.animated{animation:pulse 1s infinite}@keyframes pulse{to{opacity:0}}',
          generatedCode: '/* ' + marker + ' */ window.count=0;function loop(){window.count++;requestAnimationFrame(loop)}requestAnimationFrame(loop);'
        } });
        document.body.append(frame);
      }
    });
    for (const element of await page.locator('iframe').all()) {
      const child = await (await element.elementHandle()).contentFrame();
      await child.waitForFunction(() => typeof window.count === 'number');
      const send = play => element.evaluate((el, play) => el.contentWindow.postMessage({ type: 'augmentrart:approach', play }, '*'), play);
      await send(true);
      await child.waitForFunction(() => window.count > 2);
      await send(false);
      await child.waitForFunction(() => document.documentElement.classList.contains('augmentrart-paused'));
      const count = await child.evaluate(() => window.count);
      await page.waitForTimeout(100);
      assert.equal(await child.evaluate(() => window.count), count);
      assert.equal(await child.locator('.animated').evaluate(el => getComputedStyle(el).animationPlayState), 'paused');
      await send(true);
      await child.waitForFunction(count => window.count > count, count);
    }
    console.log(width + ' approach RAF/CSS fixtures passed');
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
