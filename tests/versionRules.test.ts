import assert from 'node:assert/strict';
import test from 'node:test';
import { invalidVersionField, undoTarget, VERSION_CODE_LIMIT } from '../src/core/versionRules.js';

test('version code fields accept the limit and reject the first character over it', () => {
  assert.equal(invalidVersionField({ htmlCode: 'h'.repeat(VERSION_CODE_LIMIT), cssCode: '', generatedCode: '' }), null);
  assert.equal(invalidVersionField({ htmlCode: 'h'.repeat(VERSION_CODE_LIMIT + 1), cssCode: '', generatedCode: '' }), 'htmlCode');
  assert.equal(invalidVersionField({ htmlCode: '', cssCode: 'c'.repeat(VERSION_CODE_LIMIT + 1), generatedCode: '' }), 'cssCode');
  assert.equal(invalidVersionField({ htmlCode: '', cssCode: '', generatedCode: 'g'.repeat(VERSION_CODE_LIMIT + 1) }), 'generatedCode');
});

test('undo skips a deleted ancestor and returns the nearest live ancestor', () => {
  assert.equal(undoTarget(4, [
    { id: 1, parentVersionId: null }, { id: 2, parentVersionId: 1, deletedAt: new Date() },
    { id: 3, parentVersionId: 2 }, { id: 4, parentVersionId: 3 },
  ]), 3);
  assert.equal(undoTarget(3, [
    { id: 1, parentVersionId: null }, { id: 2, parentVersionId: 1, deletedAt: new Date() },
    { id: 3, parentVersionId: 2 },
  ]), 1);
  assert.equal(undoTarget(1, [{ id: 1, parentVersionId: null }]), null);
});
