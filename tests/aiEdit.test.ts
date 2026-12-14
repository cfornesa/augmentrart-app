import assert from 'node:assert/strict';
import test from 'node:test';
import { applyAiEdit } from '../src/core/aiEdit.js';
import type { AiPieceCode } from '../src/core/aiRules.js';

const code: AiPieceCode = { htmlCode: '<main>hello</main>', cssCode: 'main { color: red }', generatedCode: 'start();' };

test('applies one unique match and preserves every other byte', () => {
  const result = applyAiEdit(code, 'html', [{ field: 'htmlCode', find: 'hello', replace: 'world' }]);
  assert.deepEqual(result, { ok: true, code: { ...code, htmlCode: '<main>world</main>' } });
});

test('refuses a missing or repeated find', () => {
  assert.deepEqual(applyAiEdit(code, 'html', [{ field: 'htmlCode', find: 'absent', replace: 'x' }]), { ok: false });
  assert.deepEqual(applyAiEdit({ ...code, htmlCode: 'x x' }, 'html', [{ field: 'htmlCode', find: 'x', replace: 'y' }]), { ok: false });
});

test('an empty find appends the replacement to its field', () => {
  assert.deepEqual(applyAiEdit(code, 'html', [{ field: 'htmlCode', find: '', replace: '!' }]), {
    ok: true, code: { ...code, htmlCode: '<main>hello</main>!' },
  });
});

test('html, css and js targets cannot write another field', () => {
  assert.deepEqual(applyAiEdit(code, 'html', [{ field: 'cssCode', find: 'red', replace: 'blue' }]), { ok: false });
  assert.deepEqual(applyAiEdit(code, 'css', [{ field: 'htmlCode', find: 'hello', replace: 'world' }]), { ok: false });
  assert.deepEqual(applyAiEdit(code, 'js', [{ field: 'cssCode', find: 'red', replace: 'blue' }]), { ok: false });
});

test('all pairs apply atomically and an unchanged result is refused', () => {
  assert.deepEqual(applyAiEdit(code, 'html', [
    { field: 'htmlCode', find: 'hello', replace: 'world' },
    { field: 'cssCode', find: 'missing', replace: 'blue' },
  ]), { ok: false });
  assert.deepEqual(applyAiEdit(code, 'html', [{ field: 'htmlCode', find: '', replace: '' }]), { ok: false });
});
