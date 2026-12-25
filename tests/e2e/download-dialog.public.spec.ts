import { test, expect } from '@playwright/test';
import express from 'express';
import { createServer } from 'vite';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { unzipSync, strFromU8 } from 'fflate';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import type { FileStore } from '../../src/server/db/fileStore.js';
import type { FileStorage } from '../../src/server/storage/fileStorage.js';
import { resolve } from 'node:path';
import { createDownloadRoutes } from '../../src/server/features/download/routes.js';
import type { EditorStore } from '../../src/server/db/editorStore.js';

test('single piece ZIP dialog on regular and immersive surfaces', async ({ page }, info) => {
  const app = express();
  const imageId = '1'.repeat(32);
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aX0AAAAASUVORK5CYII=', 'base64');
  const code = { htmlCode: '<div id="augmentrart-settings" data-instrument="synth" data-camera-overlay="on" data-hand-motion="on" data-immersive-hand-motion="off"> </div><h1>Test art</h1><img src="/files/${imageId}">'.replace('${imageId}', imageId), cssCode: '', generatedCode: '' };
  const pieces = { async read() { return { piece: { slug: 'test-piece', title: 'Test piece', status: 'active' },
    version: { ...code, id: 1, versionNumber: 1 }, versions: [] }; } } as unknown as EditorStore;
  app.get('/api/editor/pieces/test-piece', (_req, res) => res.json({ piece: { status: 'active' }, version: code }));
  app.use('/api', createDownloadRoutes({ pieces, modelScriptPath: '',
    files: { async listLibrary() { return { files: [{ id: imageId, contentType: 'image/png', sizeBytes: image.length, objectName: 'image' }], total: 1 }; } } as unknown as FileStore,
    storage: { async read() { return Readable.from([image]); } } as unknown as FileStorage }, {
    configured: true, readUserId: () => 'owner', lookup: { async findArtistByClerkUserId() { return { id: 1, deleted: false }; } }
  }));
  const vite = await createServer({ configFile: false, server: { middlewareMode: true },
    plugins: [{ name: 'test-auth', enforce: 'pre', resolveId(id) { if (id === '@clerk/react') return resolve('tests/downloadAuth.ts'); } }] });
  app.get(['/piece/test-piece', '/view/test-piece'], (_req, res) => res.type('html').send(
    '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script type="module" src="/tests/download.mount.tsx"></script></body></html>'));
  app.use(vite.middlewares);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  try {
    for (const surface of ['/piece/test-piece', '/view/test-piece?form=immersive']) {
      await page.goto(base + surface);
      await page.getByRole('button', { name: 'Download menu' }).click();
      await expect(page.getByLabel('Keyboard/piano')).toBeVisible();
      await expect(page.getByLabel('Hand-tracking/camera theremin')).toBeVisible();
      const full = page.getByRole('button', { name: /Full ZIP \(about/ });
      const nonCamera = page.getByRole('button', { name: /Non-Camera ZIP \(about/ });
      await expect(full).toBeEnabled({ timeout: 30_000 });
      for (const [button, tracking] of [[full, surface.startsWith('/piece/')], [nonCamera, false]] as const) {
        const box = await button.boundingBox();
        expect(box!.height).toBeGreaterThanOrEqual(44);
        const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
        expect(download.suggestedFilename()).toBe('test-piece.zip');
        const zip = unzipSync(await readFile((await download.path())!));
        expect(zip['test-piece.html']).toBeDefined();
        expect(Boolean(zip['assets/hand_landmarker.task'])).toBe(tracking);
        expect(strFromU8(zip.README!)).toContain('Test piece');
        if (surface.startsWith('/piece/') && tracking) {
          const directory = info.outputPath('offline');
          for (const [name, bytes] of Object.entries(zip)) {
            const output = directory + '/' + name;
            await mkdir(resolve(output, '..'), { recursive: true });
            await writeFile(output, bytes);
          }
          const offline = await page.context().newPage();
          await offline.goto(pathToFileURL(directory + '/test-piece.html').href);
          const frame = offline.frameLocator('#piece');
          await expect.poll(() => frame.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
          await offline.close();
        }
      }
      await info.attach('surface-' + (surface.startsWith('/piece') ? 'regular' : 'immersive'), { body: 'Passed at ' + page.viewportSize()?.width + ' px', contentType: 'text/plain' });
    }
  } finally { server.close(); await vite.close(); }
});
