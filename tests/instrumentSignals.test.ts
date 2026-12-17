import test from 'node:test';
import assert from 'node:assert/strict';
import { instrumentBinding, isInstrumentSignal, portableInstrumentScript } from '../src/core/instrumentSignals.js';
import { buildPieceDownload } from '../src/core/pieceDownload.js';

const html = '<div id="augmentrart-settings" data-instrument="synth" data-hand-motion="on" data-immersive-instrument="none" data-immersive-hand-motion="off"></div>';
test('only declared bindings load the engine and immersive settings inherit or override', () => {
  assert.equal(instrumentBinding('<p>Art</p>'), null);
  assert.deepEqual(instrumentBinding(html), { instrument: 'synth', camera: false, hand: true, placement: 'overlay' });
  assert.equal(instrumentBinding(html, true), null);
  assert.equal(instrumentBinding('<div id="augmentrart-settings" data-camera-overlay="on"></div>', true)?.camera, true);
});
test('signals accept bounded positions and MIDI notes only', () => {
  assert.equal(isInstrumentSignal({ type: 'augmentrart:hand', x: .2, y: 1, present: true }), true);
  assert.equal(isInstrumentSignal({ type: 'augmentrart:note', midi: 60, on: false }), true);
  for (const value of [null, {}, { type: 'augmentrart:hand', x: NaN, y: 0, present: true },
    { type: 'augmentrart:note', midi: 128, on: true }, { type: 'augmentrart:note', midi: 2.5, on: true }])
    assert.equal(isInstrumentSignal(value), false);
});
test('portable engine requires a binding and explicit assets and states its contents', () => {
  const version = { htmlCode: html, cssCode: '', generatedCode: '' };
  const base = { title: 'Art', version, view: 'regular' as const, pieceUrl: 'https://example.test/piece/art' };
  const assets = { script: 'window.engineMarker=1;', loader: 'YQ==', binary: 'Yg==', model: 'Yw==' };
  const small = buildPieceDownload(base);
  const large = buildPieceDownload({ ...base, instrumentAssets: assets });
  assert.ok(!small.includes('engineMarker'));
  assert.ok(large.includes('engineMarker'));
  assert.ok(large.includes('instrument and camera engine'));
  assert.ok(Buffer.byteLength(large) > Buffer.byteLength(small));
  assert.ok(!buildPieceDownload({ ...base, version: { ...version, htmlCode: '' }, instrumentAssets: assets }).includes('engineMarker'));
  assert.ok(portableInstrumentScript(instrumentBinding(html)!, assets).includes('createObjectURL'));
});
