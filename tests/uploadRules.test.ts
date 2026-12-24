import assert from 'node:assert/strict';
import test from 'node:test';
import { performance } from 'node:perf_hooks';
import { inspectUploadBytes, MAX_UPLOAD_BYTES, trimUploadName, uploadDeleteWarning, uploadReplaceWarning } from '../src/core/uploadRules.js';
import { glbBytes, gltfBytes, jpegBytes, pngBytes, textBytes } from './fixtures/uploadBytes.js';

function inspectedFile(bytes: Buffer) {
  const result = inspectUploadBytes(bytes);
  assert.ok('file' in result);
  return result.file;
}

test('inspects the four allowed file types from their bytes', () => {
  assert.equal(inspectedFile(pngBytes()).contentType, 'image/png');
  assert.equal(inspectedFile(jpegBytes()).contentType, 'image/jpeg');
  assert.equal(inspectedFile(glbBytes()).contentType, 'model/gltf-binary');
  assert.equal(inspectedFile(gltfBytes()).contentType, 'model/gltf+json');
  assert.deepEqual(inspectUploadBytes(textBytes()), { error: 'wrong_type' });
});

test('refuses malformed and multi-file models, accepting data addresses', () => {
  const external = { asset: { version: '2.0' }, buffers: [{ uri: 'mesh.bin' }] };
  assert.deepEqual(inspectUploadBytes(gltfBytes(external)), { error: 'model_not_single_file' });
  assert.deepEqual(inspectUploadBytes(glbBytes({ asset: { version: '2.0' }, images: [{ uri: 'image.png' }] })), { error: 'model_not_single_file' });
  assert.equal(inspectedFile(gltfBytes({ asset: { version: '2.0' }, buffers: [{ uri: 'data:application/octet-stream;base64,AA==' }], images: [{ uri: 'data:image/png;base64,AA==' }] })).role, 'model');
  assert.deepEqual(inspectUploadBytes(Buffer.from('glTF\x02\0\0\0')), { error: 'wrong_type' });
});

test('defines the ten MiB cap and trims names to the database limit', () => {
  assert.equal(MAX_UPLOAD_BYTES, 10_485_760);
  assert.equal(trimUploadName('  artwork.png  '), 'artwork.png');
  assert.equal(trimUploadName(` ${'x'.repeat(130)} `).length, 120);
  assert.equal(trimUploadName(undefined), '');
});

test('rejects a near-cap space-then-character body within the time bound', () => {
  const bytes = Buffer.alloc(MAX_UPLOAD_BYTES, 0x20);
  bytes[bytes.length - 1] = 0x78;
  const started = performance.now();
  assert.deepEqual(inspectUploadBytes(bytes), { error: 'wrong_type' });
  const elapsedMs = performance.now() - started;
  assert.ok(elapsedMs < 1_500, `inspection took ${elapsedMs.toFixed(1)} ms (limit: 1500 ms)`);
});

test('upload names retain whole characters at the limit', () => {
  assert.equal(trimUploadName('a'.repeat(119) + '🌍x'), 'a'.repeat(119) + '🌍');
});

test('delete warnings name affected pieces and public impact', () => {
  assert.match(uploadDeleteWarning([]), /cannot undo/i);
  assert.match(uploadDeleteWarning([{ title: 'Orbit', status: 'draft' }]), /Used now in: Orbit/);
  assert.match(uploadDeleteWarning([{ title: 'Orbit', status: 'active' }]), /Visitors will see the gap at once/);
});

test('replacement warnings name visitor effects only for published pieces', () => {
  assert.doesNotMatch(uploadReplaceWarning([]), /Visitors/);
  assert.doesNotMatch(uploadReplaceWarning([{ title: 'Draft', status: 'draft' }]), /Visitors/);
  assert.match(uploadReplaceWarning([{ title: 'Live', status: 'active' }]), /Visitors will see the change at once/);
});
