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

test('after an edit, the preview matches the saved version', () => {
  const savedVersion = {
    htmlCode: '<main>The edited shape</main>',
    cssCode: 'main { color: blue; }',
    generatedCode: 'document.body.dataset.edited = "yes";',
  };
  assert.equal(previewDocument(savedVersion, 'Edited piece'), buildPieceDocument({ title: 'Edited piece', version: savedVersion }));
});

const owned = 'a'.repeat(32);
const second = 'b'.repeat(32);
const foreign = 'c'.repeat(32);
const access = { [owned]: '111.aaa', [second]: '222.bbb' };

test('the preview differs from the saved document only by per-file tokens', () => {
  const state = {
    htmlCode: `<img src="/files/${owned}" alt="one">`,
    cssCode: `body { background: url(/files/${second}); }`,
    generatedCode: `const picture = "/files/${owned}";`,
  };
  const before = { ...state };
  const preview = previewDocument(state, 'Parity title', access);
  assert.ok(preview.includes(`/files/${owned}?access=111.aaa`));
  assert.ok(preview.includes(`/files/${second}?access=222.bbb`));
  const stripped = preview.replaceAll('?access=111.aaa', '').replaceAll('?access=222.bbb', '');
  assert.equal(stripped, buildPieceDocument({ title: 'Parity title', version: state }));
  assert.deepEqual(state, before);
});

test('an address that is not one of the owner\'s files gets no token', () => {
  const state = { htmlCode: `<img src="/files/${foreign}"><img src="/files/${owned}0"><img src="/other/${owned}">`, cssCode: '', generatedCode: '' };
  assert.equal(previewDocument(state, 'Parity title', access), buildPieceDocument({ title: 'Parity title', version: state }));
});
