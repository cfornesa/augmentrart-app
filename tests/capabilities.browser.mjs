import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, configFile: false });
await server.listen();
const address = server.httpServer.address();
const browser = await chromium.launch();
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    for (const [kind, surface, count] of [['aframe', 'immersive', 5], ['three', 'immersive', 5], ['regular', 'regular', 7]]) {
      await page.goto('http://127.0.0.1:' + address.port);
      await page.evaluate(async ({ kind, surface }) => {
        document.body.innerHTML = '<div id="root"></div>';
        history.replaceState(null, '', '?kind=' + kind + '&surface=' + surface);
        await import('/tests/capabilities.browser.tsx');
      }, { kind, surface });
      for (const name of ['camera', 'piano', 'theremin', 'hand', 'sound'])
        await page.getByRole('button', { name, exact: true }).waitFor();
      await page.getByRole('button', { name: 'Guide', exact: true }).click();
      const titles = ['Look', 'Move', 'Orbit', 'Zoom', 'Stop safely', 'Interaction ownership', 'Return to interact'];
      for (let i = 0; i < count; i++) {
        await page.getByRole('heading', { name: titles[i], exact: true }).waitFor();
        if (i + 1 < count) await page.getByRole('button', { name: 'Next' }).click();
      }
      assert.equal(await page.getByRole('button', { name: 'Next' }).isDisabled(), true);
      process.stdout.write(width + ' ' + kind + ': controls and ' + count + ' guide steps passed\n');
    }
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
