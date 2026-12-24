import assert from 'node:assert/strict';
import test from 'node:test';
import { addedMediaIds, detailsFields, mediaState, parseMediaRefs } from '../src/core/mediaRules.js';
import { inspectUploadBytes } from '../src/core/uploadRules.js';

test('GIF and WebP signatures are images and RIFF WAVE remains audio', () => {
  for (const signature of ['GIF87a', 'GIF89a']) {
    assert.deepEqual(inspectUploadBytes(Buffer.from(signature)), { file: { contentType: 'image/gif', extension: 'gif', role: 'image' } });
  }
  for (const chunk of ['VP8 ', 'VP8L', 'VP8X']) {
    const bytes = Buffer.from('RIFF0000WEBP' + chunk);
    assert.deepEqual(inspectUploadBytes(bytes), { file: { contentType: 'image/webp', extension: 'webp', role: 'image' } });
  }
  assert.deepEqual(inspectUploadBytes(Buffer.from('RIFF0000WAVE')), { file: { contentType: 'audio/wav', extension: 'wav', role: 'audio' } });
  assert.deepEqual(inspectUploadBytes(Buffer.from('RIFF0000WEBPXXXX')), { error: 'wrong_type' });
});

test('confirmation and reference rules enforce limits, order and identity', () => {
  assert.equal(mediaState('image', null), 'draft');
  assert.equal(mediaState('model', new Date()), 'ready');
  assert.equal(mediaState('audio', null), 'ready');
  assert.equal(detailsFields({ title: 'A', description: '', altText: ' ' }, 'image'), null);
  assert.equal(detailsFields({ title: 'x'.repeat(121), description: '', altText: 'A' }, 'image'), null);
  assert.equal(detailsFields({ title: 'A', description: '', altText: 'x'.repeat(501) }, 'image'), null);
  assert.deepEqual(detailsFields({ title: ' A ', description: '', altText: ' B ' }, 'image'), { title: 'A', description: '', altText: 'B' });
  const a = 'a'.repeat(32), b = 'b'.repeat(32);
  const refs = parseMediaRefs([{ fileId: b, intent: ' sky ', sortOrder: 99 }, { fileId: a, intent: 'floor' }])!;
  assert.deepEqual(refs, [{ fileId: b, intent: 'sky', sortOrder: 0 }, { fileId: a, intent: 'floor', sortOrder: 1 }]);
  assert.deepEqual(addedMediaIds(refs, [refs[1]!]), [b]);
  assert.equal(parseMediaRefs([refs[0], refs[0]]), null);
  assert.equal(parseMediaRefs([{ fileId: a, intent: 'x'.repeat(201) }]), null);
  assert.equal(parseMediaRefs(Array.from({ length: 11 }, (_, i) => ({ fileId: String(i).padStart(32, '0'), intent: '' }))), null);
  assert.equal(parseMediaRefs([{ fileId: '../x', intent: '' }]), null);
});

import { incompatibleMedia, mediaIncompatibilityMessage } from '../src/core/mediaRules.js';

test('media compatibility checks only new models and ignores settings as content', () => {
  const code = (htmlCode = '', cssCode = '', generatedCode = '') => ({ htmlCode, cssCode, generatedCode });
  const setting = (kind: string) => `<div id="augmentrart-settings" data-piece-kind="${kind}" hidden></div>`;
  const image = { fileId: 'a', title: 'Cloud', role: 'image' as const };
  const model = { fileId: 'b', title: 'Moon', role: 'model' as const };
  const two = code('<h1>Flat</h1>'), three = code('<a-scene></a-scene>');
  const inserted = code('<model-viewer></model-viewer>');
  const refused = { title: 'Moon', reason: 'piece_2d' as const };
  assert.equal(incompatibleMedia(two, two, [image]), null);
  assert.equal(incompatibleMedia(three, three, [image]), null);
  assert.equal(incompatibleMedia(three, inserted, [model]), null);
  assert.equal(incompatibleMedia(code(), inserted, [model]), null);
  assert.equal(incompatibleMedia(code(setting('auto')), inserted, [model]), null);
  assert.deepEqual(incompatibleMedia(two, inserted, [model]), refused);
  assert.deepEqual(incompatibleMedia(code(setting('2d')), code(setting('2d') + inserted.htmlCode), [model]), refused);
  assert.equal(incompatibleMedia(code(setting('3d')), code(setting('3d')), [model]), null);
  for (const content of [code('', 'body{}'), code('', '', 'draw()')])
    assert.deepEqual(incompatibleMedia(content, inserted, [model]), refused);
  assert.equal(incompatibleMedia(two, two, []), null);
  assert.equal(mediaIncompatibilityMessage(refused), 'Moon is a 3D model, and this piece is 2D. Set Piece kind to 3D, save, then add it.');
});
