import test from 'node:test';
import assert from 'node:assert/strict';
import { roomLayout, SLOT_PITCH, ROOM_MARGIN } from '../src/core/roomLayout.js';

for (const count of [0, 1, 2, 9, 60]) {
  test(`room layout for ${count} pieces`, () => {
    const layout = roomLayout(count, SLOT_PITCH, ROOM_MARGIN);
    assert.equal(layout.wallLength, count * SLOT_PITCH + 2 * ROOM_MARGIN);
    assert.equal(layout.slots.length, count);
    if (!count) { assert.deepEqual(layout.extent, { min: 0, max: 0 }); return; }
    assert.equal(layout.extent.min, layout.slots[0]!.x - ROOM_MARGIN);
    assert.equal(layout.extent.max, layout.slots.at(-1)!.x + ROOM_MARGIN);
    for (let i = 1; i < count; i++) assert.equal(layout.slots[i]!.x - layout.slots[i-1]!.x, SLOT_PITCH);
  });
}
