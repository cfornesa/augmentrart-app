// Run against a fresh disposable database with DATABASE_URL set.
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import express from 'express';
import { Pool } from 'pg';
import { unzipSync, strFromU8 } from 'fflate';
import { setupDatabase } from '../src/server/db/setup.js';
import { PostgresEditorStore } from '../src/server/db/editorStore.js';
import { PostgresAdditionsStore } from '../src/server/db/additionsStore.js';
import { PostgresPhotoDrawingStore } from '../src/server/db/photoDrawingStore.js';
import { PostgresFileStore } from '../src/server/db/fileStore.js';
import { createDownloadRoutes } from '../src/server/features/download/routes.js';
import { createDrawingRoutes } from '../src/server/features/photo/drawingRoutes.js';
import { createAdditionsRoutes } from '../src/server/features/additions/routes.js';
import { seedDrawingFixture } from './photoDrawingFixture.js';
import { writeSetting } from '../src/core/pieceRegistry.js';
import { insert, threeSession } from '../src/core/threeSession.js';

assert.ok(process.env.DATABASE_URL);
await setupDatabase();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const maker = await browser.newPage();
const image = Buffer.from(await maker.evaluate(() => {
  const canvas = document.createElement('canvas'); canvas.width = 800; canvas.height = 600;
  const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#335588'; ctx.fillRect(0, 0, 800, 600);
  return canvas.toDataURL().split(',')[1]!;
}), 'base64');
await maker.close();
const f = await seedDrawingFixture(pool);
let photo = writeSetting(f.code, 'on', 'visitor-download');
await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2', [photo, f.version]);
const artist = insert(threeSession(), 'cube', [-1, 0, 0]).record;
const local = insert(threeSession(artist), 'sphere', [1, 0, 0]).record;
local.objects[1]!.colour = '#ff0000';
const pieceId = (await pool.query<{ id: number }>(
  "INSERT INTO pieces (slug,artist_id,title,status) VALUES ('download-3d',$1,'Download 3D','active') RETURNING id", [f.owner])).rows[0]!.id;
let html = '<div id="augmentrart-settings"></div><main style="position:fixed;inset:0;background:#223344"></main>';
for (const [key, value] of [['piece-kind', '3d'], ['visitor-editing', 'on'], ['visitor-download', 'on']] as const)
  html = writeSetting(html, value, key);
const version = (await pool.query<{ id: number }>(
  'INSERT INTO piece_versions (piece_id,version_number,html_code) VALUES ($1,1,$2) RETURNING id', [pieceId, html])).rows[0]!.id;
await pool.query('UPDATE pieces SET current_version_id=$1 WHERE id=$2', [version, pieceId]);
const additions = new PostgresAdditionsStore(pool);
assert.notEqual(typeof await additions.save('download-3d', f.owner, 0, artist), 'string');
const pieces = new PostgresEditorStore(pool);
const host = (await build({ entryPoints: ['src/web/features/additions/host.ts'], bundle: true, format: 'iife', write: false })).outputFiles[0]!.contents;
const dir = await mkdtemp(join(tmpdir(), 'visitor-download-proof-'));
const hostPath = join(dir, 'host.js'); await writeFile(hostPath, host);
const readers = { configured: false, readUserId: () => null, lookup: { async findArtistByClerkUserId() { return null; } } };
const api = express();
api.use(createDownloadRoutes({ pieces, additions, drawings: new PostgresPhotoDrawingStore(pool),
  additionsHostPath: hostPath, files: new PostgresFileStore(pool),
  storage: { async read() { return Readable.from([image]); } } as unknown as import('../src/server/storage/fileStorage.js').FileStorage,
  modelScriptPath: '/unused' }, readers));
api.use(createDrawingRoutes(new PostgresPhotoDrawingStore(pool), readers));
api.use(createAdditionsRoutes(additions, readers));
const vite = await createServer({
  configFile: false, plugins: [react(), { name: 'download-fixture', configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const url = new URL(req.url ?? '/', 'http://localhost');
      if (url.pathname === '/fixture') {
        res.setHeader('Content-Type', 'text/html');
        res.end('<html><head><script type="module">import R from "/@react-refresh";R.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>t=>t;window.__vite_plugin_react_preamble_installed__=true;</script><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/visitorDownload.mount.tsx"></script></body></html>');
      } else if (url.pathname === '/vendor/additions-host.js') {
        res.setHeader('Content-Type', 'text/javascript'); res.end(host);
      } else if (url.pathname === '/files/' + f.file) {
        res.setHeader('Content-Type', 'image/png'); res.setHeader('Access-Control-Allow-Origin', '*'); res.end(image);
      } else if (url.pathname === '/fixture-data') {
        void (async () => {
          const slug = url.searchParams.get('kind') === 'photo' ? f.slug : 'download-3d';
          const view = await pieces.read(f.owner, slug);
          const record = (await additions.read(slug))?.record;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ slug, title: slug, description: '', artist: { slug: 'artist', name: 'Artist' },
            version: view!.version, additions: record }));
        })().catch(() => { res.statusCode = 500; res.end(); });
      } else if (url.pathname.startsWith('/api/')) {
        req.url = req.url!.slice(4); api(req as express.Request, res as express.Response, next);
      } else next();
    });
  } }], server: { host: '127.0.0.1', port: 0 },
});
await vite.listen();
const address = vite.httpServer!.address(); assert.ok(address && typeof address !== 'string');
const base = 'http://127.0.0.1:' + address.port;
async function redPixels(data: Buffer) {
  const page = await browser.newPage();
  try { return await page.evaluate(async encoded => {
    const image = new Image(); image.src = 'data:image/png;base64,' + encoded; await image.decode();
    const c = document.createElement('canvas'); c.width = image.width; c.height = image.height;
    const ctx = c.getContext('2d')!; ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, c.width, c.height).data;
    let count = 0;
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i]! > 180 && pixels[i+1]! < 90 && pixels[i+2]! < 90) count++;
    return count;
  }, data.toString('base64')); } finally { await page.close(); }
}
try {
  const before = await (await fetch(base + '/api/pieces/download-3d/additions')).text();
  for (const width of [375, 1280]) for (const kind of ['3d', 'photo']) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true });
    const page = await context.newPage();
    if (kind === '3d') await page.addInitScript(record => {
      localStorage.setItem('augmentrart:three:visitor:download-3d', JSON.stringify(record));
    }, local);
    await page.goto(base + '/fixture?kind=' + kind);
    await page.getByRole('button', { name: 'Download piece' }).waitFor();
    if (kind === '3d') {
      await page.frameLocator('iframe').locator('canvas[data-augmentrart-additions="layer"]').waitFor();
      await page.waitForTimeout(1000);
    } else {
      await page.locator('.photo-drawing-canvas').waitFor();
      await page.locator('.photo-drawing-canvas').evaluate((canvas: HTMLCanvasElement) => {
        const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#ff0000';
        ctx.fillRect(canvas.width / 4, canvas.height / 4, canvas.width / 2, canvas.height / 2);
      });
    }
    const downloads: import('@playwright/test').Download[] = [];
    page.on('download', d => downloads.push(d));
    page.on('response', r => { if (r.url().includes('/download/visitor/')) console.log('Download response', r.status()); });
    await page.getByRole('button', { name: 'Download piece' }).click();
    for (let i = 0; i < 150 && downloads.length < 2; i++) await page.waitForTimeout(100);
    if (downloads.length !== 2) console.log('Page text', await page.locator('body').innerText());
    assert.equal(downloads.length, 2, width + ' ' + kind + ' downloads');
    const zipPath = join(dir, width + '-' + kind + '.zip');
    await downloads[0]!.saveAs(zipPath);
    const pngPath = join(dir, width + '-' + kind + '.png'); await downloads[1]!.saveAs(pngPath);
    const { readFile } = await import('node:fs/promises');
    const zip = unzipSync(await readFile(zipPath));
    assert.ok(await redPixels(await readFile(pngPath)) > 30, width + ' ' + kind + ' PNG shows changes');
    if (kind === '3d') {
      assert.deepEqual(JSON.parse(strFromU8(zip['additions.json']!)), local);
      assert.equal(await (await fetch(base + '/api/pieces/download-3d/additions')).text(), before);
    } else assert.ok(zip['assets/drawing.png']);
    const folder = join(dir, width + '-' + kind);
    for (const [name, bytes] of Object.entries(zip)) {
      const path = join(folder, name); await mkdir(dirname(path), { recursive: true }); await writeFile(path, bytes);
    }
    const offline = await context.newPage();
    await offline.goto(pathToFileURL(join(folder, kind === '3d' ? 'download-3d.html' : f.slug + '.html')).href);
    const frame = offline.frameLocator('#piece');
    if (kind === '3d') await frame.locator('canvas[data-augmentrart-additions="layer"]').waitFor();
    else await frame.locator('img[alt=""]').waitFor();
    await offline.waitForTimeout(1000);
    assert.ok(await redPixels(await offline.screenshot()) > 30, width + ' ' + kind + ' offline page shows changes');
    await context.close();
    console.log('PASS', width, kind, 'ZIP, PNG and offline page');
  }
} finally { await vite.close(); await browser.close(); await pool.end(); }
