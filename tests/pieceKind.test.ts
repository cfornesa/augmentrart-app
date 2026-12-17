import assert from 'node:assert/strict';
import test from 'node:test';
import { pieceKind } from '../src/core/pieceKind.js';
import { templates } from '../src/core/templates/index.js';
import { seedPieces } from '../src/server/db/seedData.js';
import { buildPieceDocument } from '../src/core/pieceDocument.js';

test('starters and seeds have the expected automatic kind', () => {
  for (const template of templates) {
    assert.equal(pieceKind(template), ['aframe', 'threejs'].includes(template.id) ? '3d' : '2d', template.id);
  }
  for (const seed of seedPieces) assert.equal(pieceKind(seed), '2d', seed.slug);
});

test('artist overrides win in both directions', () => {
  const setting = (kind: string) => `<div id="augmentrart-settings" data-piece-kind="${kind}"></div>`;
  assert.equal(pieceKind({ htmlCode: setting('2d') + '<a-scene></a-scene>', generatedCode: '' }), '2d');
  assert.equal(pieceKind({ htmlCode: setting('3d') + '<p>Flat</p>', generatedCode: '' }), '3d');
  assert.equal(pieceKind({ htmlCode: '<model-viewer></model-viewer>', generatedCode: '' }), '3d');
  assert.equal(pieceKind({ htmlCode: '', generatedCode: "import * as THREE from 'three'" }), '3d');
});

test('world steering is included only when requested', () => {
  const input = { title: 'Test', version: { htmlCode: '', cssCode: '', generatedCode: '' } };
  assert.doesNotMatch(buildPieceDocument(input), /augmentrart:reset-view/);
  assert.match(buildPieceDocument({ ...input, worldSteering: true }), /augmentrart:reset-view/);
});
