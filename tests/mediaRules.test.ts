import assert from 'node:assert/strict';
import test from 'node:test';
import { addedMediaIds, confirmationFields, mediaState, parseMediaRefs } from '../src/core/mediaRules.js';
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
  assert.equal(confirmationFields({ title: 'A', altText: ' ' }), null);
  assert.equal(confirmationFields({ title: 'x'.repeat(121), altText: 'A' }), null);
  assert.equal(confirmationFields({ title: 'A', altText: 'x'.repeat(501) }), null);
  assert.deepEqual(confirmationFields({ title: ' A ', altText: ' B ' }), { title: 'A', altText: 'B' });
  const a = 'a'.repeat(32), b = 'b'.repeat(32);
  const refs = parseMediaRefs([{ fileId: b, intent: ' sky ', sortOrder: 99 }, { fileId: a, intent: 'floor' }])!;
  assert.deepEqual(refs, [{ fileId: b, intent: 'sky', sortOrder: 0 }, { fileId: a, intent: 'floor', sortOrder: 1 }]);
  assert.deepEqual(addedMediaIds(refs, [refs[1]!]), [b]);
  assert.equal(parseMediaRefs([refs[0], refs[0]]), null);
  assert.equal(parseMediaRefs([{ fileId: a, intent: 'x'.repeat(201) }]), null);
  assert.equal(parseMediaRefs(Array.from({ length: 11 }, (_, i) => ({ fileId: String(i).padStart(32, '0'), intent: '' }))), null);
  assert.equal(parseMediaRefs([{ fileId: '../x', intent: '' }]), null);
});
