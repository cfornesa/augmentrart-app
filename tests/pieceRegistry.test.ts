import assert from 'node:assert/strict';
import test from 'node:test';
import { readSetting, writeSetting, PIECE_SETTINGS } from '../src/core/pieceRegistry.js';

test('registry defines the click placement setting', () => {
  assert.deepEqual(PIECE_SETTINGS[0], { key: 'click-placement', name: 'Where new things appear when you click', part: 'settings', attribute: 'data-click-placement', values: ['exact', 'top', 'middle', 'bottom'], default: 'exact' });
});
test('missing and unknown settings default to exact', () => {
  assert.equal(readSetting('<p>hi</p>'), 'exact');
  assert.equal(readSetting('<div id="augmentrart-settings" data-click-placement="odd" hidden></div>'), 'exact');
});
test('writes and reads each allowed value, keeping one reserved element', () => {
  for (const value of PIECE_SETTINGS[0].values) {
    const html = writeSetting(writeSetting('<main></main>', 'top'), value);
    assert.equal(readSetting(html), value);
    assert.equal((html.match(/id="augmentrart-settings"/g) || []).length, 1);
  }
});

test('every control round trips without losing other controls or legacy attributes', () => {
  const legacy = '<div id="augmentrart-settings" data-click-placement="top" hidden></div>';
  for (const item of PIECE_SETTINGS) {
    for (const value of item.values) {
      const html = writeSetting(legacy, value, item.key);
      assert.equal(readSetting(html, item.key), value);
      assert.equal(readSetting(html), item.key === 'click-placement' ? value : 'top');
      for (const other of PIECE_SETTINGS.filter(other => other.key !== item.key))
        assert.equal(readSetting(html, other.key), readSetting(legacy, other.key));
    }
    const invalid = `<div id="augmentrart-settings" ${item.attribute}="invalid" hidden></div>`;
    assert.equal(readSetting(invalid, item.key), item.default);
  }
});

test('downloads default on and preserve other settings when switched off', () => {
  const html = '<div id="augmentrart-settings" data-click-placement="top" hidden></div>';
  assert.equal(readSetting(html, 'download'), 'on');
  const changed = writeSetting(html, 'off', 'download');
  assert.equal(readSetting(changed, 'download'), 'off');
  assert.equal(readSetting(changed), 'top');
  assert.equal(readSetting(writeSetting(changed, 'on', 'download'), 'download'), 'on');
});
