import test from 'node:test';
import assert from 'node:assert/strict';
import { moveTo, moveAction } from '../src/core/roomMove.js';
import { roomDirectionStep, moveRoom } from '../src/web/features/rooms/movement.js';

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

test('direction steps share the rotated movement and wall clamps', () => {
  const extent = { min: -240, max: 240 }, position = { x: 0, z: 0 };
  assert.deepEqual(roomDirectionStep(position, 0, 'ArrowUp', extent), { x: 0, z: -32 });
  assert.deepEqual(roomDirectionStep(position, 0, 'ArrowLeft', extent), { x: -32, z: 0 });
  assert.deepEqual(roomDirectionStep(position, 90, 'ArrowUp', extent), moveRoom(position, 90, 0, -32, extent));
  assert.deepEqual(roomDirectionStep({ x: 239, z: 0 }, 0, 'ArrowRight', extent), { x: 240, z: 0 });
  assert.deepEqual(roomDirectionStep({ x: 0, z: -900 }, 0, 'ArrowUp', extent), { x: 0, z: -900 });
});
