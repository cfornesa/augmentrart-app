import assert from 'node:assert/strict';
import test from 'node:test';
import { applyAiEdit } from '../src/core/aiEdit.js';
import type { AiPieceCode } from '../src/core/aiRules.js';

const code: AiPieceCode = { htmlCode: '<main>hello</main>', cssCode: 'main { color: red }', generatedCode: 'start();' };

test('applies one unique match and preserves every other byte', () => {
  const result = applyAiEdit(code, 'html', [{ field: 'htmlCode', find: 'hello', replace: 'world' }]);
  assert.deepEqual(result, { ok: true, code: { ...code, htmlCode: '<main>world</main>' } });
});

test('refuses a missing find and applies a repeated find everywhere', () => {
  assert.deepEqual(applyAiEdit(code, 'html', [{ field: 'htmlCode', find: 'absent', replace: 'x' }]), { ok: false });
  assert.deepEqual(applyAiEdit({ ...code, htmlCode: 'x x' }, 'html', [{ field: 'htmlCode', find: 'x', replace: 'y' }]), { ok: true, code: { ...code, htmlCode: 'y y' } });
});

test('one repeated pair replaces every exact occurrence, whether sent once or per place', () => {
  const repeated = { ...code, htmlCode: '<p>x</p>\n<p>x</p>' };
  const pair = { field: 'htmlCode' as const, find: '<p>x</p>', replace: '<p>y</p>' };
  assert.deepEqual(applyAiEdit(repeated, 'html', [pair, pair]), { ok: true, code: { ...repeated, htmlCode: '<p>y</p>\n<p>y</p>' } });
  assert.deepEqual(applyAiEdit({ ...repeated, htmlCode: `${repeated.htmlCode}\n<p>x</p>` }, 'html', [pair]), { ok: true, code: { ...repeated, htmlCode: '<p>y</p>\n<p>y</p>\n<p>y</p>' } });
  assert.deepEqual(applyAiEdit(repeated, 'html', [pair]), { ok: true, code: { ...repeated, htmlCode: '<p>y</p>\n<p>y</p>' } });
});

test('falls back to whole-line whitespace matching only when exact text is absent', () => {
  const indented = { ...code, htmlCode: '  <p>hello</p>  ' };
  assert.deepEqual(applyAiEdit(indented, 'html', [{ field: 'htmlCode', find: '<p>hello</p>', replace: '<p>world</p>' }]), {
    ok: true, code: { ...indented, htmlCode: '  <p>world</p>  ' },
  });
  assert.deepEqual(applyAiEdit({ ...indented, htmlCode: `${indented.htmlCode}\n <p>hello</p>` }, 'html', [{ field: 'htmlCode', find: '<p>hello</p>', replace: '<p>world</p>' }]), { ok: true, code: { ...indented, htmlCode: '  <p>world</p>  \n <p>world</p>' } });
});

test('an empty find appends the replacement to its field', () => {
  assert.deepEqual(applyAiEdit(code, 'html', [{ field: 'htmlCode', find: '', replace: '!' }]), {
    ok: true, code: { ...code, htmlCode: '<main>hello</main>!' },
  });
});

test('the same append sent twice appends once', () => {
  const append = { field: 'htmlCode' as const, find: '', replace: '!' };
  assert.deepEqual(applyAiEdit(code, 'html', [append, append]), {
    ok: true, code: { ...code, htmlCode: '<main>hello</main>!' },
  });
});

test('two different appends both apply in order', () => {
  assert.deepEqual(applyAiEdit(code, 'html', [
    { field: 'htmlCode', find: '', replace: ' first' },
    { field: 'htmlCode', find: '', replace: ' second' },
  ]), { ok: true, code: { ...code, htmlCode: '<main>hello</main> first second' } });
});

test('a repeated append with an empty replacement is refused as unchanged', () => {
  const append = { field: 'htmlCode' as const, find: '', replace: '' };
  assert.deepEqual(applyAiEdit(code, 'html', [append, append]), { ok: false });
});

test('a repeated append beside a pair that matches nowhere refuses the whole edit', () => {
  const append = { field: 'htmlCode' as const, find: '', replace: '!' };
  assert.deepEqual(applyAiEdit(code, 'html', [append, append,
    { field: 'htmlCode', find: 'missing', replace: 'found' },
  ]), { ok: false });
});

test('a repeated append to a field outside the target is refused', () => {
  const append = { field: 'cssCode' as const, find: '', replace: '!' };
  assert.deepEqual(applyAiEdit(code, 'html', [append, append]), { ok: false });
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
