import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
await server.listen();
const base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch();
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    page.on('pageerror', error => process.stderr.write(error.message + '\n'));
    await page.route('**/api/**', route => route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({ piece: { slug: 'broken', title: 'Broken', description: '',
        artist: { slug: 'ada', name: 'Ada', bio: '' },
        version: { versionNumber: 1, htmlCode: '', cssCode: '', generatedCode: 'throw new Error("fixture")' } } })
    }));
    await page.route('**/artist/**/wall', route => route.fulfill({
      contentType: 'text/html', body: '<div id="root"></div><script type="module">import Refresh from "/@react-refresh"; Refresh.injectIntoGlobalHook(window); window.$RefreshReg$ = () => {}; window.$RefreshSig$ = () => type => type; window.__vite_plugin_react_preamble_installed__ = true; import("/tests/errorStates.browser.tsx");</script>'
    }));
    await page.route('**/api/artists/**', route => route.fulfill({ status: 500, body: 'failed' }));
    for (const [path, message] of [
      ['/piece/broken', 'This piece could not run.'],
      ['/embed/broken', 'This piece could not run.'],
      ['/artist/ada/wall', 'We could not load this wall.'],
      ['/picker', 'We could not load this. Try again.'],
    ]) {
      await page.route('**' + path, route => route.fulfill({
        contentType: 'text/html', body: '<div id="root"></div><script type="module">import Refresh from "/@react-refresh"; Refresh.injectIntoGlobalHook(window); window.$RefreshReg$ = () => {}; window.$RefreshSig$ = () => type => type; window.__vite_plugin_react_preamble_installed__ = true; import("/tests/errorStates.browser.tsx");</script>'
      }));
      await page.goto(base + path);
      const alert = page.getByRole('alert');
      try { await alert.getByText(message, { exact: true }).waitFor({ timeout: 7000 }); } catch (error) { process.stderr.write(await page.locator('body').innerText() + '\n' + JSON.stringify(page.frames().map(f => f.url())) + '\n'); throw error; }
      assert.equal(await alert.getByRole('button').count(), 0);
      process.stdout.write(width + ' ' + path + ' passed\n');
      await page.unroute('**' + path);
    }
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
