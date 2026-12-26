import test from 'node:test';
import assert from 'node:assert/strict';
import { canDraw, containRect, drawingPoint, drawingSize } from '../src/web/features/photo/drawing.js';

test('drawing access follows all four settings for each visitor', () => {
  for (const [setting, expected] of [
    ['off', [false, false, false]], ['owner', [false, false, true]],
    ['signed-in', [false, true, true]], ['anyone', [true, true, true]],
  ] as const) {
    assert.deepEqual([[false, false], [true, false], [true, true]].map(
      ([signed, owner]) => canDraw(setting, signed!, owner!)), expected);
  }
  assert.equal(canDraw('owner', false, true), false);
});

test('contained photo points stay aligned at phone and desktop widths', () => {
  const pixels = drawingSize(3200, 2000);
  assert.deepEqual(pixels, { width: 1600, height: 1000 });
  for (const width of [375, 1280]) {
    const r = containRect(width, 600, 3200, 2000);
    const point = drawingPoint((r.left + r.width * .25) - r.left,
      (r.top + r.height * .75) - r.top, r.width, r.height, pixels);
    assert.deepEqual(point, { x: 400, y: 750 });
  }
  assert.deepEqual(drawingSize(400, 800), { width: 400, height: 800 });
});

import { photoPiece } from '../src/core/photoPiece.js';
import { readSetting } from '../src/core/pieceRegistry.js';

test('new photo pieces allow anyone to draw', () => {
  assert.equal(readSetting(photoPiece('a'.repeat(32), 'Photo').code.htmlCode, 'drawing'), 'anyone');
});
