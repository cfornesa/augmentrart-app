import assert from 'node:assert/strict';
import test from 'node:test';
import { roomLook, validRoomLook, ROOM_LOOK_DEFAULTS, ROOM_FRAMES } from '../src/core/roomLook.js';

test('room look accepts only six digit hex and listed frames', () => {
  const look = { wall: '#ABC123', floor: '#123456', ceiling: '#ffffff', frame: 'slim' };
  assert.deepEqual(roomLook(look), look);
  assert.equal(validRoomLook(look), true);
  for (const bad of ['red', '#fff', '#12345678', 'red; color: black', null, 42]) {
    assert.equal(validRoomLook({ ...look, wall: bad }), false);
    assert.equal(roomLook({ ...look, wall: bad }).wall, ROOM_LOOK_DEFAULTS.wall);
  }
  assert.equal(validRoomLook({ ...look, frame: 'url(x)' }), false);
  assert.equal(roomLook({ ...look, frame: 'url(x)' }).frame, ROOM_LOOK_DEFAULTS.frame);
  assert.deepEqual(roomLook(undefined), ROOM_LOOK_DEFAULTS);
  for (const frame of ROOM_FRAMES) assert.equal(validRoomLook({ ...look, frame }), true);
});
