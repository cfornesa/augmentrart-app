import { expect, test } from '@playwright/test';
import express from 'express';
import { createServer } from 'vite';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { resolve } from 'node:path';

test('viewer and room capture CSS backgrounds and external pictures', async ({ page }) => {
  const app = express();
  const vite = await createServer({ configFile: false, server: { middlewareMode: true } });
  app.get('/picture.svg', (_req, res) => res.type('svg').send('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#ff0000"/></svg>'));
  app.get('/slow.svg', (req, res) => {
    setTimeout(() => res.type('svg').send('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="red"/></svg>'), Number(req.query.ms));
  });
  app.get('/', (_req, res) => res.type('html').send('<!doctype html><body></body>'));
  app.use(vite.middlewares);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  try {
    await page.goto(base);
    const result = await page.evaluate(async () => {
      const docPath = '/src/core/pieceDocument.ts', overlayPath = '/src/web/components/WallOverlay.tsx';
      const { buildPieceDocument } = await import(docPath);
      const { captureSceneFrame, useFrameCapture } = await import(overlayPath);
      const reactPath = '/node_modules/.vite/deps/react.js';
      const react = (await import(/* @vite-ignore */ reactPath)).default;
      const domPath = '/node_modules/.vite/deps/react-dom_client.js';
      const { createRoot } = (await import(/* @vite-ignore */ domPath)).default;
      async function pixel(src: string | null) {
        if (!src) return null;
        const img = new Image();
        await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = reject; img.src = src; });
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
        const ctx = c.getContext('2d')!; ctx.drawImage(img, 0, 0);
        return [...ctx.getImageData(20, 20, 1, 1).data];
      }
      async function run(htmlCode: string, cssCode: string, generatedCode = '') {
        const frame = document.createElement('iframe'); frame.sandbox.add('allow-scripts');
        frame.srcdoc = buildPieceDocument({ title: 'Test', thumbnailCapture: true, version: { htmlCode, cssCode, generatedCode } });
        const loaded = new Promise<void>(resolve => frame.onload = () => resolve());
        document.body.append(frame); await loaded;
        const room = await pixel(await captureSceneFrame(frame));
        let download: string | null = null;
        const original = URL.createObjectURL;
        const host = document.createElement('div'); document.body.append(host);
        const root = createRoot(host);
        let captured: Blob | null = null;
        const originalClick = HTMLAnchorElement.prototype.click;
        const blobs = new Map<string, Blob>();
        URL.createObjectURL = blob => { const url = original.call(URL, blob); blobs.set(url, blob as Blob); return url; };
        HTMLAnchorElement.prototype.click = function () { captured = blobs.get(this.href) ?? null; };
        const frameRef = { current: frame };
        try {
          function Harness() {
            const state = useFrameCapture(frameRef, 'test');
            return react.createElement('button', { onClick: state.capture }, 'capture');
          }
          root.render(react.createElement(Harness));
          while (!host.querySelector('button')) await new Promise(r => setTimeout(r, 10));
          host.querySelector('button')!.click();
          const end = Date.now() + 12500;
          while (!captured && Date.now() < end) await new Promise(r => setTimeout(r, 20));
          if (captured) download = original.call(URL, captured);
          return { room, viewer: await pixel(download) };
        } finally {
          URL.createObjectURL = original; HTMLAnchorElement.prototype.click = originalClick;
          root.unmount(); host.remove(); frame.remove();
        }
      }
      const captures = [
        await run('<div class="art"></div>', '.art{position:fixed;inset:0;background:url(/picture.svg) center / cover}'),
        await run('<img src="/picture.svg" style="position:fixed;inset:0;width:100%;height:100%">', ''),
        await run('<canvas width="200" height="200"></canvas>', '', "const c=document.querySelector('canvas').getContext('2d');c.fillStyle='red';c.fillRect(0,0,200,200)"),
        await run('<img src="data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="red"/></svg>') + '" style="position:fixed;inset:0;width:100%;height:100%">', '')
      ];
      const thumbnailPath = '/src/web/features/thumbnails/thumbnailApi.ts';
      const { captureThumbnail } = await import(thumbnailPath);
      const slow = await Promise.all([2000, 4000].map(async ms => {
        const blob = await captureThumbnail({ htmlCode: '<div class="art"></div>', cssCode: '.art{position:fixed;inset:0;background:url(/slow.svg?ms=' + ms + ') center / cover}', generatedCode: '' }, 'Slow');
        return blob ? pixel(URL.createObjectURL(blob)) : null;
      }));
      const downloadPath = '/src/core/pieceDownload.ts';
      const { buildPieceDownload } = await import(downloadPath);
      const outer = document.createElement('iframe');
      outer.srcdoc = buildPieceDownload({ title: 'Test', view: 'regular', pieceUrl: '/', version: {
        htmlCode: '<div class="art"></div>', cssCode: '.art{position:fixed;inset:0;background:url(/picture.svg) center / cover}', generatedCode: ''
      } });
      const ready = new Promise<void>(resolve => outer.onload = () => resolve());
      document.body.append(outer); await ready;
      const win = outer.contentWindow!;
      let portableImage: string | null = null;
      const anchor = (win as Window & typeof globalThis).HTMLAnchorElement.prototype;
      anchor.click = function () { portableImage = this.href; };
      win.document.querySelector<HTMLButtonElement>('#capture')!.click();
      const end = Date.now() + 12500;
      while (!portableImage && Date.now() < end && !win.document.querySelector('#notice')?.textContent?.includes('No picture')) await new Promise(r => setTimeout(r, 20));
      const portable = await pixel(portableImage);
      outer.remove();
      return { captures, slow, portable };
    });
    for (const capture of result.captures) {
      expect.soft(capture.room).toEqual([255, 0, 0, 255]);
      expect.soft(capture.viewer).toEqual([255, 0, 0, 255]);
    }
    expect(result.slow).toEqual([[255, 0, 0, 255], [255, 0, 0, 255]]);
    expect(result.portable).toEqual([255, 0, 0, 255]);
  } finally { server.close(); await vite.close(); }
});

test('publish completes with a title tile or a failed capture', async ({ page }) => {
  const app = express();
  const vite = await createServer({ configFile: false, server: { middlewareMode: true },
    plugins: [{ name: 'capture-test-auth', enforce: 'pre', resolveId(id) { if (id === '@clerk/react') return resolve('tests/walkFixesAuth.ts'); } }] });
  app.get('/workspace/piece/test/publish', (_req, res) => res.type('html').send(
    '<!doctype html><html><body><div id="root"></div><script type="module" src="/tests/walkFixes.mount.tsx"></script></body></html>'));
  app.use(vite.middlewares);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  try {
    for (const [mode, message] of [['tile', 'Title tile saved.'], ['failure', 'Thumbnail could not be saved.']]) {
      await page.goto(base + '/workspace/piece/test/publish?capture=' + mode);
      await page.getByRole('button', { name: 'Publish with this description' }).click();
      await expect(page.getByRole('status')).toContainText('Published.');
      await expect(page.getByRole('status')).toContainText(message!);
    }
  } finally { server.close(); await vite.close(); }
});
