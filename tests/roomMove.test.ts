import test from 'node:test';
import assert from 'node:assert/strict';
import { moveTo, moveAction } from '../src/core/roomMove.js';

test('target is clamped to the existing room extent', () => {
  assert.deepEqual(moveTo({x:0,z:0},{x:500,z:-1000},{min:-240,max:240}).at(-1), {x:240,z:-900});
});
test('all input cancels a glide and focused pieces open', () => {
  for (const input of ['key','drag','button','hand']) assert.equal(moveAction(input, true), 'cancel');
  assert.equal(moveAction('piece', true), 'open');
  assert.equal(moveAction('piece', false), 'move');
});
test('reduced motion jumps to the target', () => {
  assert.deepEqual(moveTo({x:0,z:0},{x:80,z:-50},{min:-240,max:240},true), [{x:80,z:-50}]);
});
