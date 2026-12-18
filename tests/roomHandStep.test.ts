import test from 'node:test';
import assert from 'node:assert/strict';
import { roomHandStep } from '../src/web/features/rooms/movement.js';
import { createSilentRoomController } from '../src/web/features/rooms/SilentRoomController.js';

const neutral = { present: true, turn: 0, look: 0, sideways: 0, forward: 0 };
test('room hand rates have a dead zone, bounded smoothing and immediate loss', () => {
  const zero = roomHandStep(neutral, null, 1/60);
  assert.equal(zero.turn, 0); assert.equal(zero.look, 0);
  assert.equal(roomHandStep({ ...neutral, turn: .01, look: -.01 }, zero, 1/60).turn, 0);
  const first = roomHandStep({ ...neutral, turn: 10, look: -10 }, zero, 1/60);
  assert.ok(first.turn > 0 && first.look < 0);
  assert.ok(first.turn < 108 / 60);
  const lost = roomHandStep({ ...neutral, present: false }, first, 1/60);
  assert.equal(lost.turn, 0); assert.equal(lost.look, 0);
  assert.deepEqual(lost.move, { sideways: 0, forward: 0 });
});

test('steady and jittering traces are bounded and frame-rate independent', () => {
  function trace(hz: number) {
    let previous: ReturnType<typeof roomHandStep> | null = null, total = 0;
    for (let i = 0; i < hz; i++) {
      previous = roomHandStep({ ...neutral, turn: .3, look: -.2 }, previous, 1/hz);
      total += previous.turn;
    }
    return total;
  }
  assert.ok(Math.abs(trace(30) - trace(120)) < 1);
  let steady = roomHandStep({ ...neutral, turn: 10 }, null, 1);
  const capped = steady;
  steady = roomHandStep({ ...neutral, turn: 10 }, steady, 1);
  assert.ok(steady.rate.turn <= 108 && steady.rate.turn > 107);
  assert.ok(Math.abs(steady.turn - 108) < Math.abs(capped.turn - 108));
  const stopped = roomHandStep(neutral, steady, 1/60);
  assert.equal(stopped.turn, 0);
  let previous: ReturnType<typeof roomHandStep> | null = null;
  for (let i = 0; i < 120; i++) {
    previous = roomHandStep({ ...neutral, turn: i % 2 ? .02 : -.02 }, previous, 1/60);
    assert.equal(previous.turn, 0);
  }
});

test('mirrored right and down look right and down, locked movement follows yaw and loss stops', () => {
  const c = createSilentRoomController(), p = { x: 0, z: 0 };
  const s = { present: true, x: .5, y: .5, palmScale: 1, pinch: false };
  c.sample(s, 0); c.sample({ ...s, x: .7, y: .7 }, 16);
  c.step(p, 0, { min: -1000, max: 1000 }, 3);
  assert.ok(c.look().x > 0 && c.look().y > 0);
  c.sample({ ...s, present: false }, 32);
  assert.deepEqual(c.look(), { x: 0, y: 0 });
  assert.deepEqual(c.step(p, 0, { min: -1000, max: 1000 }, 3), p);
});
