import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPieceDocument } from '../src/core/pieceDocument.js';
import { previewDocument } from '../src/web/features/editor/previewDocument.js';

const cases = [
  { name: 'empty', state: { htmlCode: '', cssCode: '', generatedCode: '' } },
  { name: 'normal', state: { htmlCode: '<main>Hello</main>', cssCode: 'main { color: red; }', generatedCode: 'document.body.dataset.ready = "yes";' } },
  { name: 'closing tags in code', state: { htmlCode: '<div>safe</div>', cssCode: 'body::after { content: "</style>"; }', generatedCode: 'const sample = "</script>";' } },
];

for (const { name, state } of cases) {
  test(`editor preview matches the piece document for ${name} code`, () => {
    assert.equal(previewDocument(state, 'Parity title'), buildPieceDocument({ title: 'Parity title', version: state }));
  });
}
