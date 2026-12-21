import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import ControlBar from '../src/web/features/controls/ControlBar.js';
import { PieceInfoCard } from '../src/web/screens/PiecePage.js';
import { exhibitControls } from '../src/core/exhibitControls.js';
import { instrumentBinding } from '../src/core/instrumentSignals.js';
import { writeSetting } from '../src/core/pieceRegistry.js';

const html = '<div id="augmentrart-settings" data-camera-overlay="on" data-instrument="synth" data-hand-motion="on"></div>';
const base = { slug: 'test', standalone: false, fullscreen: false, toggleFullscreen() {}, capture() {}, capturing: false, captureFailed: false };
test('piece scheme maps controls and respects hidden exhibit controls', () => {
  const hidden = writeSetting(html, 'hide', 'exhibit-camera');
  const controls = exhibitControls(hidden, 'interactive');
  assert.equal(controls.camera, false);
  const markup = renderToStaticMarkup(createElement(ControlBar, {
    ...base, scheme: { controls, binding: instrumentBinding(hidden), changeSound() {} }
  }));
  for (const label of ['View piece full size', 'Take screenshot', 'Piece controls', 'Expand view']) assert.ok(markup.includes(label));
  assert.ok(!markup.includes('Download menu'));
  assert.ok(!markup.includes('Reset view'));
});
test('piece card shows existing metadata and current version', () => {
  const markup = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(PieceInfoCard, {
    ownerAvailable: false, piece: { slug: 'test', title: 'Orbit', description: 'A piece', artist: { slug: 'artist', name: 'Artist' },
      version: { versionNumber: 3, htmlCode: '', cssCode: '', generatedCode: '' } }
  })));
  for (const row of ['Orbit', 'Version', 'About this piece', 'A piece', 'Embed Source', '/embed/test', 'Immersive view']) assert.ok(markup.includes(row));
  assert.match(markup, /<dt>Version<\/dt><dd>3<\/dd>/);
  assert.ok(!markup.includes('Earlier versions'));
});

test('download eligibility requires the owner read and an active enabled piece', async () => {
  const { canDownload } = await import('../src/web/features/download/DownloadButton.js');
  const oldFetch = globalThis.fetch;
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { location: { search: '' } } });
  try {
    globalThis.fetch = async () => new Response(null, { status: 404 });
    assert.equal(await canDownload('visitor', 'test'), null);
    const response = (status: string, htmlCode: string) => Response.json({ piece: { status }, version: { htmlCode } });
    globalThis.fetch = async () => response('draft', '');
    assert.equal((await canDownload('owner', 'test'))?.allowed, false);
    globalThis.fetch = async () => response('active', '<div id="augmentrart-settings" data-download="off"></div>');
    assert.equal((await canDownload('owner', 'test'))?.allowed, false);
    globalThis.fetch = async () => response('active', '');
    assert.equal((await canDownload('owner', 'test'))?.allowed, true);
  } finally {
    globalThis.fetch = oldFetch;
    if (oldWindow) Object.defineProperty(globalThis, 'window', oldWindow);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('download panel controls have the same 44 pixel floor', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile('src/web/styles.css', 'utf8');
  assert.match(css, /\.piece-download-panel :is\(button, input, select\) \{ min-height: 44px; min-width: 44px; \}/);
});

test('exported world accepts only arrow key steering', async () => {
  const { buildPieceDocument } = await import('../src/core/pieceDocument.js');
  const { runInNewContext } = await import('node:vm');
  const document = buildPieceDocument({ title: 'Test', worldSteering: true,
    version: { htmlCode: '', cssCode: '', generatedCode: '' } });
  const script = document.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script);
  const handlers: Record<string, (event: { key: string; preventDefault(): void }) => void> = {};
  runInNewContext(script, { window: { addEventListener(name: string, fn: typeof handlers[string]) { handlers[name] = fn; } },
    requestAnimationFrame() {}, performance: { now: () => 0 } });
  for (const key of ['w', 'a', 's', 'd', 'W', 'A', 'S', 'D', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
    let prevented = false;
    handlers.keydown!({ key, preventDefault() { prevented = true; } });
    assert.equal(prevented, key.startsWith('Arrow'), key);
    handlers.keyup!({ key, preventDefault() {} });
  }
});
