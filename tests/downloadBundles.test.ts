import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { Readable } from 'node:stream';
import { unzipSync, strFromU8 } from 'fflate';
import { compressedZipPartSize, DOWNLOAD_FEATURES, downloadBundle, parseDownloadFeatures } from '../src/core/downloadBundle.js';
import type { InstrumentBinding } from '../src/core/instrumentSignals.js';
import type { EditorStore, EditorView } from '../src/server/db/editorStore.js';
import type { FileStore } from '../src/server/db/fileStore.js';
import type { FileStorage } from '../src/server/storage/fileStorage.js';
import { createDownloadRoutes } from '../src/server/features/download/routes.js';
import { portableAssets } from '../src/server/instrumentAssets.js';
import { resolve } from 'node:path';

const settings: InstrumentBinding = { instrument: 'synth', camera: true, hand: true, mic: true,
  mode: 'step', placement: 'overlay', effects: ['flanger'] };

test('ZIP part estimates use level 6 compressed payload size', () => {
  const repetitive = 'piece-code-'.repeat(2000);
  assert.ok(compressedZipPartSize(repetitive) < Buffer.byteLength(repetitive) / 10);
  assert.ok(compressedZipPartSize(repetitive) > 0);
});

test('all feature combinations obey camera, effects and microphone rules', () => {
  for (let mask = 0; mask < 8; mask++) {
    const features = DOWNLOAD_FEATURES.filter((_, i) => mask & (1 << i));
    const bundle = downloadBundle(features, settings);
    assert.equal(bundle.instruments, Boolean(mask & 1));
    assert.equal(bundle.camera, Boolean(mask & 2));
    assert.equal(bundle.hand, Boolean((mask & 2) && (mask & 4)));
    assert.deepEqual(bundle.effects, mask & 1 ? ['flanger'] : []);
    assert.equal(bundle.microphone, false);
    assert.ok(!bundle.binding?.mic);
    assert.equal(bundle.engine, Boolean(mask & 3));
    if (bundle.binding && !(mask & 1)) assert.equal(bundle.binding.instrument, 'none');
  }
  assert.equal(downloadBundle(DOWNLOAD_FEATURES, null).engine, false);
  assert.deepEqual(parseDownloadFeatures('instruments,hand movements'), ['instruments', 'hand movements']);
  assert.equal(parseDownloadFeatures('camera,camera'), null);
  assert.equal(parseDownloadFeatures(['camera']), null);
  assert.equal(parseDownloadFeatures('microphone'), null);
});

test('nontracking engine omits the MediaPipe runtime', async () => {
  const [plain, tracking] = await Promise.all([portableAssets(false), portableAssets(true)]);
  assert.ok(plain.script.length < tracking.script.length);
  assert.equal(plain.binary, '');
  assert.equal(plain.model, '');
  assert.doesNotMatch(plain.script, /@mediapipe\/tasks-vision|vision_wasm_internal|Start microphone/);
  assert.doesNotMatch(tracking.script, /Start microphone/);
});

test('wall and collection ZIPs enforce ownership and publication and explain omissions', async () => {
  const code = { htmlCode: '<h1>Art</h1>', cssCode: '', generatedCode: '' };
  const statuses = ['active', 'draft', 'archived', 'active'] as const;
  const candidates = statuses.map((status, i) => ({ slug: 'piece-' + i, title: 'Piece ' + i, status, artistId: 1 }));
  const views = new Map<string, EditorView>(candidates.map(c => [c.slug, {
    piece: { slug: c.slug, title: c.title, status: c.status },
    version: { ...code, id: 1, versionNumber: 1, ...(c.slug === 'piece-3' ? { htmlCode: '<div id="augmentrart-settings" data-download="off"></div>' } : {}) },
    versions: [],
  }]));
  const reads: string[] = [];
  const pieces = { async read(id: number, slug: string) {
    assert.equal(id, 1); reads.push(slug); return views.get(slug) ?? null;
  } } as EditorStore;
  const app = express();
  app.use(createDownloadRoutes({ pieces, modelScriptPath: '', downloads: {
    async listCandidates(_id, collection) {
      return [...candidates, ...(collection ? [{ slug: 'foreign', title: 'Other art', status: 'active' as const, artistId: 2 }] : [])];
    },
  } }, { configured: true, readUserId: r => (r as express.Request).headers.authorization ?? null,
    lookup: { async findArtistByClerkUserId(id) { return id === 'owner' ? { id: 1, deleted: false } : id === 'gone' ? { id: 2, deleted: true } : null; } } }));
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    for (const kind of ['wall', 'collection']) {
      assert.equal((await fetch(`${base}/download/${kind}.zip`)).status, 401);
      const res = await fetch(`${base}/download/${kind}.zip?features=`, { headers: { authorization: 'owner' } });
      assert.equal(res.status, 200);
      const head = await fetch(`${base}/download/${kind}.zip?features=`, { method: 'HEAD', headers: { authorization: 'owner' } });
      assert.equal(head.status, 200);
      assert.equal(head.headers.get('content-length'), res.headers.get('content-length'));
      assert.equal((await head.arrayBuffer()).byteLength, 0);
      assert.equal((await fetch(`${base}/download/${kind}.zip`, { method: 'HEAD' })).status, 401);
      const bytes = new Uint8Array(await res.arrayBuffer());
      assert.equal(Number(res.headers.get('content-length')), bytes.length);
      const files = unzipSync(bytes);
      assert.deepEqual(Object.keys(files).sort(), ['README', 'pieces/piece-0.html']);
      const readme = strFromU8(files.README!);
      for (const title of ['Piece 1', 'Piece 2', 'Piece 3']) assert.ok(readme.includes(title));
      if (kind === 'collection') assert.ok(readme.includes('Other art'));
      const html = strFromU8(files['pieces/piece-0.html']!);
      assert.match(html, /Microphone access is excluded/);
      assert.match(html, /sandbox="allow-scripts"/);
    }
    assert.ok(!reads.includes('foreign') && !reads.includes('piece-1') && !reads.includes('piece-2'));
    assert.equal((await fetch(base + '/download/wall.zip?features=bad', { headers: { authorization: 'owner' } })).status, 400);
    assert.equal((await fetch(base + '/download/wall.zip', { headers: { authorization: 'gone' } })).status, 410);
    assert.equal((await fetch(base + '/download/pieces/piece-3', { headers: { authorization: 'owner' } })).status, 403);
  } finally { server.close(); await once(server, 'close'); }
});

test('size and selection follow surface bindings and tracking files', async () => {
  const { estimateSize, FULL_SELECTION, nonCameraSelection, selectDownload, parseSelection } = await import('../src/core/downloadBundle.js');
  const { instrumentBinding } = await import('../src/core/instrumentSignals.js');
  const html = '<div id="augmentrart-settings" data-instrument="synth" data-hand-motion="on" data-camera-overlay="on" data-immersive-hand-motion="off" data-immersive-camera-overlay="off"></div>';
  const parts = { code: 100, media: 200, chrome: 300, model: 0, engine: 1000, trackingEngine: 2000, loader: 336883, wasm: 14754812, handModel: 7819105 };
  const piece = { regular: parts, immersive: parts, regularBinding: instrumentBinding(html), immersiveBinding: instrumentBinding(html, true) };
  const nonCamera = nonCameraSelection(FULL_SELECTION);
  assert.ok(estimateSize(piece, 'regular', FULL_SELECTION) > estimateSize(piece, 'regular', nonCamera));
  assert.ok(estimateSize(piece, 'regular', FULL_SELECTION) > estimateSize(piece, 'immersive', FULL_SELECTION));
  assert.equal(selectDownload(FULL_SELECTION, piece.regularBinding).tracking, true);
  assert.equal(selectDownload(nonCamera, piece.regularBinding).tracking, false);
  assert.equal(parseSelection('bad'), null);
  const same = { ...piece, immersiveBinding: piece.regularBinding };
  assert.equal(estimateSize(same, 'regular', FULL_SELECTION), estimateSize(same, 'immersive', FULL_SELECTION));
});

test('compressed estimate stays within ten percent of built media and instrument ZIPs', async () => {
  const app = express();
  const mediaId = 'a'.repeat(32);
  const media = Buffer.alloc(160_000);
  for (let i = 0; i < media.length; i++) media[i] = (i * 73 + (i >> 3)) & 255;
  const file = { id: mediaId, contentType: 'image/png', sizeBytes: media.length, objectName: 'media' };
  const versions = new Map([
    ['media-piece', { htmlCode: `<img src="/files/${mediaId}">`, cssCode: 'main{color:#135}', generatedCode: '', mediaRefs: [{ fileId: mediaId, intent: 'image', sortOrder: 0 }] }],
    ['instrument-piece', { htmlCode: '<div id="augmentrart-settings" data-instrument="synth" data-camera-overlay="off"></div><main>Keys</main>', cssCode: 'main{color:#315}', generatedCode: '', mediaRefs: [] }],
    ['model-piece', { htmlCode: '<script src="/vendor/model-viewer.min.js"></script><script src="/vendor/media-helper.js"></script><model-viewer></model-viewer>', cssCode: '', generatedCode: '', mediaRefs: [] }],
  ]);
  const pieces = { async read(_artistId: number, slug: string) {
    const version = versions.get(slug);
    return version ? { piece: { slug, title: slug, status: 'active' as const }, version: { ...version, id: slug === 'media-piece' ? 1 : 2, versionNumber: 1 }, versions: [] } : null;
  } } as unknown as EditorStore;
  app.use('/api', createDownloadRoutes({ pieces,
    modelScriptPath: resolve('node_modules/@google/model-viewer/dist/model-viewer-umd.min.js'),
    mediaScriptPath: resolve('src/core/mediaHelper.js'),
    files: { async listLibrary() { return { files: [file], total: 1 }; } } as unknown as FileStore,
    storage: { async read() { return Readable.from([media]); } } as unknown as FileStorage }, {
    configured: true, readUserId: () => 'owner', lookup: { async findArtistByClerkUserId() { return { id: 1, deleted: false }; } },
  }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  try {
    for (const [slug, selection] of [['media-piece', '0000'], ['instrument-piece', '1010'], ['model-piece', '0000']] as const) {
      const headers = { authorization: 'owner' };
      const estimatedParts = await (await fetch(`${base}/api/download/pieces/${slug}/estimate`, { headers })).json();
      const { estimateSize } = await import('../src/core/downloadBundle.js');
      const bytes = estimateSize(estimatedParts as Parameters<typeof estimateSize>[0], 'regular', {
        keyboard: selection[0] === '1', theremin: selection[1] === '1', voices: selection[2] === '1', camera: selection[3] === '1',
      });
      const zip = await (await fetch(`${base}/api/download/pieces/${slug}?selection=${selection}`, { headers })).arrayBuffer();
      const actual = zip.byteLength;
      if (slug === 'model-piece') console.log(`model-piece ZIP estimate ${bytes}, built ZIP ${actual}`);
      assert.ok(Math.abs(bytes - actual) / actual <= 0.1, `${slug}: estimate ${bytes}, ZIP ${actual}`);
    }
  } finally { server.close(); await once(server, 'close'); }
});

test('dialog renders selections, sized actions and 44 pixel controls', async () => {
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { DownloadOptions } = await import('../src/web/features/download/DownloadButton.js');
  const { FULL_SELECTION } = await import('../src/core/downloadBundle.js');
  const parts = { code: 100, media: 200, chrome: 300, model: 0, engine: 1000, trackingEngine: 2000, loader: 30, wasm: 1000000, handModel: 2000000 };
  const binding = { instrument: 'synth', camera: true, hand: true, placement: 'overlay' as const };
  const html = renderToStaticMarkup(createElement(DownloadOptions, {
    parts: { regular: parts, immersive: parts, regularBinding: binding, immersiveBinding: binding },
    surface: 'regular', selection: FULL_SELECTION, change() {}, download() {}, busy: false, failed: false
  }));
  assert.equal((html.match(/role="switch"/g) ?? []).length, 4);
  assert.doesNotMatch(html, /type="checkbox"/);
  assert.match(html, /Full ZIP \(about /);
  assert.match(html, /Non-Camera ZIP \(about /);
  assert.ok(html.includes('min-height:44px'));
});
