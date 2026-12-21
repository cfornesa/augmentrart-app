import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { instrumentBundle } from '../src/server/instrumentAssets.js';
import { writeSetting } from '../src/core/pieceRegistry.js';

let html = '<main>Art</main><model-viewer></model-viewer>';
for (const [key, value] of [['instrument', 'synth'], ['mic', 'on'], ['camera-overlay', 'on'], ['piece-kind', '3d']] as const)
  html = writeSetting(html, value, key);
const piece = { slug: 'test-piece', title: 'Test piece', description: '', artist: { slug: 'artist', name: 'Artist' },
  updatedAt: '', thumbnailUrl: null, version: { versionNumber: 1, htmlCode: html, cssCode: '', generatedCode: "var model=document.querySelector('model-viewer');model.cameraOrbit='0rad 1rad 4m';model.getCameraOrbit=function(){var a=this.cameraOrbit.split(' ');return {theta:parseFloat(a[0]),phi:parseFloat(a[1]),radius:parseFloat(a[2])}};"  } };
const bundle = await instrumentBundle(false);
const server = await createServer({ configFile: false, resolve: { alias: { '@clerk/react': fileURLToPath(new URL('./overlay.clerk.ts', import.meta.url)) } }, server: { host: '127.0.0.1', port: 4209, strictPort: true },
  plugins: [{ name: 'settings-fixture', configureServer(vite) {
    vite.middlewares.use((req, res, next) => {
      const url = req.url ?? '';
      if (url.startsWith('/api/')) {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(url.startsWith('/api/pieces?') ? { pieces: [piece], total: 1 } : url.startsWith('/api/pieces/') ? { piece } : {})); return;
      }
      if (url === '/vendor/instruments/engine.js') { res.setHeader('Content-Type', 'text/javascript'); res.end(bundle); return; }
      if (url === '/room' || url === '/piece?form=immersive') {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/settings.mount.tsx"></script></body></html>'); return;
      }
      next();
    });
  }}] });
await server.listen();
const browser = await chromium.launch();
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 812 } });
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    async function dialogs() {
      await button('Piece controls').last().click();
      for (const name of ['Sound', 'Piano', 'Camera', 'Microphone']) {
        const link = page.getByRole('dialog', { name: 'Piece controls' }).getByRole('button', { name, exact: true });
        await link.waitFor();
        await link.click();
        const dialog = page.getByRole('dialog', { name, exact: true });
        await dialog.waitFor();
        if (name === 'Sound') assert.equal(await dialog.getByRole('switch', { name: 'Mute' }).count(), 1);
        if (name === 'Microphone') assert.equal(await dialog.getByLabel('Microphone effect').locator('option').count(), 8);
        await dialog.getByRole('button', { name: 'Close ' + name }).click();
      }
      await page.getByRole('button', { name: 'Close Piece controls' }).click();
    }
    await page.goto('http://127.0.0.1:4209/room');
    await button('Open Test piece').waitFor();
    await dialogs();
    console.log(width + ' room dialogs passed');
    await button('View slideshow').click();
    await dialogs();
    console.log(width + ' exhibit dialogs passed');
    await page.goto('http://127.0.0.1:4209/piece?form=immersive');
    await dialogs();
    console.log(width + ' piece dialogs passed');
    await page.locator('.immersive-world').focus();
    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(150);
    await page.keyboard.up('ArrowUp');
    await button('Piece controls').click();
    await button('Save current view').click();
    await page.waitForFunction(() => !!localStorage.getItem('augmentrart:view:test-piece'));
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('augmentrart:view:test-piece')!));
    assert.equal(saved.kind, 'model');
    await button('Default').click();
    await page.getByRole('dialog', { name: 'Piece controls' }).getByRole('button', { name: 'Reset view' }).click();
    const model = page.frameLocator('iframe').locator('model-viewer');
    await model.evaluate((el, expected) => {
      const orbit = (el as HTMLElement & { cameraOrbit: string }).cameraOrbit;
      if (!orbit.startsWith(expected + 'rad')) throw new Error('Saved pose was not restored');
    }, saved.theta);
    await button('Close Piece controls').click();
    console.log(width + ' visitor pose saved and restored');
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
