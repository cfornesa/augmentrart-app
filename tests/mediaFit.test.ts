import test from 'node:test';
import assert from 'node:assert/strict';
import { mediaFit } from '../src/core/mediaFit.js';
import { inlinePieceMedia, usesMediaScript } from '../src/core/pieceDownload.js';

test('fit recentres an off-centre box', () => {
  assert.deepEqual(mediaFit([2, 4, 6], [4, 8, 8]), { offset: [-3, -6, -7], scale: 0.75 });
});
test('fit scales large and small boxes to three units', () => {
  for (const size of [1e9, 1e-9]) {
    const fit = mediaFit([0, 0, 0], [size, size / 2, size / 4]);
    assert.ok(Math.abs(size * fit.scale - 3) < 1e-10);
  }
});
test('zero size stays unscaled', () => {
  assert.equal(mediaFit([1, 2, 3], [1, 2, 3]).scale, 1);
});
test('helper is included only when requested in portable pieces', () => {
  const code = { htmlCode: '<script src="/vendor/media-helper.js"></script>', cssCode: '', generatedCode: '' };
  assert.equal(usesMediaScript(code), true);
  assert.match(inlinePieceMedia(code, new Map(), undefined, true, '').htmlCode, /\.\.\/assets\/media-helper.js/);
  assert.match(inlinePieceMedia(code, new Map(), undefined, false, 'hello').htmlCode, /<script>hello<\/script>/);
});
