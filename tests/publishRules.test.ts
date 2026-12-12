import assert from 'node:assert/strict';
import test from 'node:test';
import { canPublish, isAllowedStatusMove, isValidDescription } from '../src/core/publishRules.js';

test('publishing permits exactly the planned status moves', () => {
  const allowed = [['draft', 'active'], ['active', 'draft'], ['draft', 'archived'], ['active', 'archived'], ['archived', 'draft']] as const;
  for (const from of ['draft', 'active', 'archived'] as const) {
    for (const to of ['draft', 'active', 'archived'] as const) {
      assert.equal(isAllowedStatusMove(from, to), allowed.some(([a, b]) => a === from && b === to), `${from} -> ${to}`);
    }
  }
  for (const invalid of [undefined, null, 'deleted', 1]) assert.equal(isAllowedStatusMove('draft', invalid), false);
});

test('publishing requires a current version and accepts descriptions up to 1000 characters', () => {
  assert.equal(canPublish(1), true); assert.equal(canPublish(null), false);
  assert.equal(isValidDescription(''), true); assert.equal(isValidDescription('x'.repeat(1000)), true);
  assert.equal(isValidDescription('x'.repeat(1001)), false); assert.equal(isValidDescription(null), false);
});
