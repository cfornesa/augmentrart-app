import test from 'node:test';
import assert from 'node:assert/strict';
import { instrumentBinding } from '../src/core/instrumentSignals.js';
import { downloadContents } from '../src/core/pieceDownload.js';
import { bundleZip, downloadExclusion } from '../src/server/features/download/bundle.js';
import { unzipSync, strFromU8 } from 'fflate';

test('explicit empty immersive effects override both regular effects and genre defaults', () => {
  for (const regular of ['data-effects="flanger"', 'data-genre="ambient"']) {
    const html = `<div id="augmentrart-settings" data-instrument="synth" ${regular} data-immersive-effects=""></div>`;
    assert.equal(instrumentBinding(html, true)?.effects, undefined);
    assert.deepEqual(instrumentBinding(html)?.effects, ['flanger']);
    assert.deepEqual(instrumentBinding(html.replace('data-immersive-effects=""', 'data-immersive-effects="same"'), true)?.effects, ['flanger']);
  }
});
test('single file without features states effects and microphone exclusion', () => {
  const text = downloadContents({ htmlCode: '', cssCode: '', generatedCode: '' });
  assert.match(text, /Sound effects/);
  assert.match(text, /Microphone access is excluded/);
});
test('README names deleted pieces and pieces belonging to deleted artists', () => {
  const items = ['Deleted piece', 'Piece of deleted artist'].map(title => ({ title, slug: title, status: 'active' as const, artistId: 1, deleted: true }));
  const omitted = items.map(item => ({ title: item.title, reason: downloadExclusion(item, null)! }));
  const readme = strFromU8(unzipSync(bundleZip(new Map(), omitted)).README!);
  for (const item of items) assert.ok(readme.includes(item.title + ' — Deleted'));
});
