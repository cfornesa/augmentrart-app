import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { instrumentBundle } from '../src/server/instrumentAssets.js';

const bundle = await instrumentBundle(false);
const server = await createServer({ configFile: false,
  resolve: { alias: { '@clerk/react': fileURLToPath(new URL('./overlay.clerk.ts', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 4209, strictPort: true },
  plugins: [{ name: 'dialog-proof', configureServer(vite) {
    vite.middlewares.use((req, res, next) => {
      if (req.url?.startsWith('/api/photo/pieces/')) {
        res.setHeader('Content-Type','application/json');
        res.end(JSON.stringify({ owner: false, canSave: false, revision: 0, png: null, base: null,
          marks: [], baseErase: [], baseHidden: false, background: { colour: '#ffffff', opacity: 100 } }));
      } else if (req.url?.startsWith('/files/')) {
        res.setHeader('Content-Type','image/svg+xml');
        res.end('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="625"><rect width="800" height="625" fill="blue"/></svg>');
      } else if (req.url === '/vendor/instruments/engine.js') { res.setHeader('Content-Type','text/javascript'); res.end(bundle); }
      else if (req.url === '/piece?form=immersive') {
        res.setHeader('Content-Type','text/html');
        res.end('<!doctype html><html><head><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/photoEditorDialog.mount.tsx"></script></body></html>');
      } else next();
    });
  }}] });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto('http://127.0.0.1:4209/piece?form=immersive');
  await page.getByRole('button', { name: 'Piece controls' }).last().click();
  const dialog = page.getByRole('dialog', { name: 'Piece controls' });
  await dialog.waitFor();
  // Reproduce the pinned dialog's previous surface rules for the before image.
  const previous = await page.addStyleTag({ content: '.piece-viewer:has(.photo-drawing-frame) .overlay-dialog.scheme-settings[aria-label="Piece controls"] { background:#000; border:none; border-radius:14px; box-shadow:0 8px 32px #0009 } .piece-viewer:has(.photo-drawing-frame) .overlay-dialog.scheme-settings[aria-label="Piece controls"] button { border:revert; border-radius:revert; background:revert; color:revert }' });
  await dialog.screenshot({ path: 'tests/evidence/photo-editor-dialog-before-375.png' });
  await previous.evaluate(e => e.parentNode?.removeChild(e));
  const style = await dialog.evaluate(e => {
    const s = getComputedStyle(e); return { radius: s.borderRadius, shadow: s.boxShadow, background: s.backgroundColor, border: s.borderTopColor };
  });
  assert.equal(style.radius, '18px');
  await dialog.screenshot({ path: 'tests/evidence/photo-editor-dialog-after-375.png' });
  console.log('Piece controls dialog at 375:', style);
} finally { await browser.close(); await server.close(); }
