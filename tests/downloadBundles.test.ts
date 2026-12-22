import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { unzipSync, strFromU8 } from 'fflate';
import { DOWNLOAD_FEATURES, downloadBundle, parseDownloadFeatures } from '../src/core/downloadBundle.js';
import type { InstrumentBinding } from '../src/core/instrumentSignals.js';
import type { EditorStore, EditorView } from '../src/server/db/editorStore.js';
import { createDownloadRoutes } from '../src/server/features/download/routes.js';
import { portableAssets } from '../src/server/instrumentAssets.js';

const settings: InstrumentBinding = { instrument: 'synth', camera: true, hand: true, mic: true,
  mode: 'step', placement: 'overlay', effects: ['flanger'] };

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
  const server = app.listen(0); await once(server, 'listening');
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
