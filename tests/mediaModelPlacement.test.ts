import test from 'node:test';
import assert from 'node:assert/strict';
import { modelFileId, modelPlacement } from '../src/core/mediaPlacement.js';
import { inlinePieceMedia, buildPieceDownload } from '../src/core/pieceDownload.js';

const id = 'a'.repeat(32);

test('model positions follow scene axes with three units of travel and depth', () => {
  assert.deepEqual(modelPlacement({ layer: 'over', x: 50, y: 50 }), [0, 0, 0]);
  assert.deepEqual(modelPlacement({ layer: 'over', x: 0, y: 0 }), [-3, 3, 0]);
  assert.deepEqual(modelPlacement({ layer: 'behind', x: 100, y: 100 }), [3, -3, -3]);
  assert.deepEqual(modelPlacement({ layer: 'behind', x: 25, y: 75 }), [-1.5, -1.5, -3]);
  for (const value of [null, undefined, { layer: 'background', fit: 'cover' },
    { layer: 'over', x: -1, y: 50 }, { layer: 'behind', x: 50, y: 101 },
    { layer: 'over', x: '50', y: 50 }, { layer: 'over', x: 1.5, y: 50 }]) {
    assert.equal(modelPlacement(value), null);
  }
});

test('model IDs survive live, ZIP and inline addresses', () => {
  for (const address of ['/files/' + id + '?access=token', 'https://example.test/files/' + id,
    'assets/media/' + id + '.glb', 'data:model/gltf-binary;base64,QUJD#augmentrart-file=' + id]) {
    assert.equal(modelFileId(address), id);
  }
  assert.equal(modelFileId('data:model/gltf-binary;base64,QUJD'), null);
  assert.equal(modelFileId('/files/' + id + 'f'), null);
});

test('inline downloads retain model identity without changing picture addresses', () => {
  const picture = 'b'.repeat(32);
  const code = { htmlCode: '', cssCode: '', generatedCode: `loadModel('/files/${id}');loadTexture('/files/${picture}')` };
  const inline = inlinePieceMedia(code, new Map([
    [id, { contentType: 'model/gltf-binary', base64: 'QUJD' }],
    [picture, { contentType: 'image/png', base64: 'REVG' }],
  ]));
  assert.ok(inline.generatedCode.includes('data:model/gltf-binary;base64,QUJD#augmentrart-file=' + id));
  assert.ok(inline.generatedCode.includes("'data:image/png;base64,REVG'"));
});

test('single ZIP portable conversion retains model identity', () => {
  const code = { htmlCode: '', cssCode: '', generatedCode: `loadModel('assets/media/${id}.glb')` };
  const document = buildPieceDownload({ title: 'Test', version: code, view: 'world', pieceUrl: '', singleZip: true,
    portableFiles: ['assets/media/' + id + '.glb'] });
  assert.match(document, /augmentrart-file=/);
});
