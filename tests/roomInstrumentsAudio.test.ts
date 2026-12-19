import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectUploadBytes } from '../src/core/uploadRules.js';
import { readSetting, writeSetting, isSettingOnlyChange } from '../src/core/pieceRegistry.js';
import { exhibitControls } from '../src/core/exhibitControls.js';

test('audio uploads are recognized from their bytes', () => {
  for (const [bytes, type] of [
    [Buffer.from('ID3' + '\\0'.repeat(10)), 'audio/mpeg'],
    [Buffer.from('RIFF0000WAVE'), 'audio/wav'],
    [Buffer.from('OggS' + '\\0'.repeat(24)), 'audio/ogg'],
  ] as const) {
    const result = inspectUploadBytes(bytes);
    assert.ok('file' in result);
    assert.equal(result.file.role, 'audio');
    assert.equal(result.file.contentType, type);
  }
});
test('recurring audio accepts only a file reference and can be cleared', () => {
  const html = '<div id="augmentrart-settings" hidden></div>';
  const path = '/files/' + 'a'.repeat(32);
  const next = writeSetting(html, path, 'recurring-audio');
  assert.equal(readSetting(next, 'recurring-audio'), path);
  assert.equal(isSettingOnlyChange(html, next), true);
  assert.equal(readSetting(writeSetting(next, 'https://example.com/a.mp3', 'recurring-audio'), 'recurring-audio'), '');
});
test('declared instruments respect independent visibility flags', () => {
  const html = '<div id="augmentrart-settings" data-instrument="synth" data-exhibit-piano="hide"></div>';
  assert.equal(exhibitControls(html, 'interactive').piano, false);
  assert.equal(exhibitControls(html, 'interactive').theremin, true);
  assert.equal(exhibitControls('<p>Art</p>', 'interactive').sound, false);
});
