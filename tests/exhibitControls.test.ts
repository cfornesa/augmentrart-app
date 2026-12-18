import test from 'node:test';
import assert from 'node:assert/strict';
import { exhibitControls } from '../src/core/exhibitControls.js';
import { writeSetting, readSetting } from '../src/core/pieceRegistry.js';

const all = '<div id="augmentrart-settings" data-camera-overlay="on" data-instrument="synth" data-hand-motion="on"></div>';
test('exhibit declarations, visibility and preview rules', () => {
  const none = { camera: false, piano: false, theremin: false, hand: false, sound: false };
  const full = { camera: true, piano: true, theremin: true, hand: true, sound: true };
  assert.deepEqual(exhibitControls('', 'interactive'), none);
  assert.deepEqual(exhibitControls(all, 'interactive'), full);
  for (const key of ['camera', 'piano', 'theremin', 'hand'] as const) {
    const hidden = writeSetting(all, 'hide', ('exhibit-' + key) as NonNullable<Parameters<typeof writeSetting>[2]>);
    assert.equal(readSetting(hidden, ('exhibit-' + key) as NonNullable<Parameters<typeof writeSetting>[2]>), 'hide');
    assert.equal(exhibitControls(hidden, 'interactive')[key], false);
    assert.equal(exhibitControls(hidden, 'interactive')[key === 'piano' ? 'theremin' : 'piano'], true);
  }
  assert.deepEqual(exhibitControls(all, 'preview'), { ...full, hand: false });
});
