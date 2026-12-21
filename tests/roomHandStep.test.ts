import test from 'node:test';
import assert from 'node:assert/strict';
import { handTurnTarget, roomHandStep, directionStep } from '../src/web/features/rooms/movement.js';
import { createSilentRoomController } from '../src/web/features/rooms/SilentRoomController.js';

test('direction keys and existing room rate remain unchanged', () => {
  assert.deepEqual(directionStep('ArrowUp'), { sideways: 0, forward: -1 });
  assert.ok(Math.abs(handTurnTarget(.15) - 12.375) < 1e-9);
  assert.equal(roomHandStep({ present: false, turn: 1, look: 1, sideways: 1, forward: 1 }, null, 1).turn, 0);
});
test('hand up moves ahead, sideways strafes, and stale samples stop at 250 ms', () => {
  const c = createSilentRoomController(), p = { x: 0, z: 0 }, extent = { min: -1000, max: 1000 };
  const s = { present: true, x: .5, y: .5, palmScale: 1, pinch: true, pointing: true };
  c.sample(s, 0); c.sample(s, 160);
  c.sample({ ...s, x: .8, y: .1 }, 180);
  const moved = c.step(p, 0, extent, 3, 190);
  assert.ok(moved.x > 0); assert.ok(moved.z < 0);
  assert.deepEqual(c.step(p, 0, extent, 3, 430), p);
  c.sample({ ...s, pinch: false }, 440);
  assert.deepEqual(c.step(p, 0, extent, 3, 441), p);
});
