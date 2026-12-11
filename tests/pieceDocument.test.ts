import assert from 'node:assert/strict';
import test from 'node:test';
import { isPublicPiece, type Piece } from '../src/core/piece.js';
import { buildPieceDocument } from '../src/core/pieceDocument.js';

const version = {
  versionNumber: 1,
  htmlCode: '<main>piece html</main>',
  cssCode: 'main { color: rebeccapurple; }',
  generatedCode: 'window.pieceLoaded = true;',
};

test('builds a complete page containing all three piece code fields', () => {
  const page = buildPieceDocument({ title: 'A piece', version });

  assert.match(page, /<main>piece html<\/main>/);
  assert.match(page, /main \{ color: rebeccapurple; \}/);
  assert.match(page, /window\.pieceLoaded = true;/);
});

test('places the error reporter before the piece script', () => {
  const page = buildPieceDocument({ title: 'A piece', version });

  assert.ok(page.indexOf("type: 'augmentrart:piece-error'") < page.indexOf('<script>window.pieceLoaded'));
  assert.match(page, /window\.parent\.postMessage\(\{ type: 'augmentrart:piece-error' \}, '\*'\)/);
});

test('closing script or style tags in piece code do not cut off the page', () => {
  const page = buildPieceDocument({
    title: 'A piece',
    version: {
      ...version,
      htmlCode: '<p>before</script><p>after</style>',
      cssCode: '/* </style> */ body { color: red; }',
      generatedCode: 'const text = "</script>"; window.pieceLoaded = text;',
    },
  });

  assert.ok(page.includes('<p>after</style>'));
  assert.ok(page.includes('<\\/style>'));
  assert.ok(page.includes('<\\/script>'));
  assert.match(page, /<\/html>\s*$/);
});

test('only active, versioned pieces with live piece and artist are public', () => {
  const piece: Piece = {
    slug: 'world',
    title: 'World',
    description: '',
    artist: { slug: 'artist', name: 'Artist', bio: '' },
    status: 'active',
    currentVersion: version,
  };

  assert.equal(isPublicPiece(piece), true);
  assert.equal(isPublicPiece({ ...piece, status: 'draft' }), false);
  assert.equal(isPublicPiece({ ...piece, status: 'archived' }), false);
  assert.equal(isPublicPiece({ ...piece, currentVersion: null }), false);
  assert.equal(isPublicPiece({ ...piece, deletedAt: '2026-12-11T00:00:00.000Z' }), false);
  assert.equal(isPublicPiece({ ...piece, artist: { ...piece.artist, deletedAt: '2026-12-11T00:00:00.000Z' } }), false);
});
