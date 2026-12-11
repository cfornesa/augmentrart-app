import assert from 'node:assert/strict';
import test from 'node:test';
import { makePieceSlug, normalizePieceTitle } from '../src/core/pieceRules.js';

test('piece titles are trimmed, bounded, and default when blank', () => {
  assert.equal(normalizePieceTitle(), 'Untitled piece');
  assert.equal(normalizePieceTitle('  '), 'Untitled piece');
  assert.equal(normalizePieceTitle('  My world  '), 'My world');
  assert.equal(normalizePieceTitle('a'.repeat(80)), 'a'.repeat(80));
  assert.equal(normalizePieceTitle('a'.repeat(81)), null);
  assert.equal(normalizePieceTitle(12), null);
});

test('piece slugs use lowercase letters, digits, hyphens, and a bounded suffix', () => {
  assert.equal(makePieceSlug(' Café / Moon 2 '), 'cafe-moon-2');
  assert.equal(makePieceSlug('A title', 2), 'a-title-2');
  assert.equal(makePieceSlug('a'.repeat(80), 100), `${'a'.repeat(36)}-100`);
  assert.match(makePieceSlug('你好'), /^[a-z0-9-]+$/);
});
