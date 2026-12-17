import test from 'node:test';
import assert from 'node:assert/strict';
import { moveGallery } from '../src/web/features/viewer/PieceViewer';

test('gallery directions translate relative to the view without changing its angle', () => {
  for (const yaw of [0, 90, -90, 45]) {
    const angle = { x: 15, y: yaw };
    const origin = { x: 0, z: 0 };
    const up = moveGallery(origin, angle.y, 'ArrowUp', 10);
    const down = moveGallery(origin, angle.y, 'ArrowDown', 10);
    const left = moveGallery(origin, angle.y, 'ArrowLeft', 10);
    const right = moveGallery(origin, angle.y, 'ArrowRight', 10);
    const rad = yaw * Math.PI / 180;
    const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-8);
    near(up.x, 10 * Math.sin(rad)); near(up.z, -10 * Math.cos(rad));
    near(down.x, -up.x); near(down.z, -up.z);
    near(right.x, 10 * Math.cos(rad)); near(right.z, 10 * Math.sin(rad));
    near(left.x, -right.x); near(left.z, -right.z);
    assert.deepEqual(angle, { x: 15, y: yaw });
    assert.deepEqual(origin, { x: 0, z: 0 });
  }
});

test('gallery movement stays inside the room', () => {
  assert.equal(moveGallery({ x: 239, z: 0 }, 0, 'ArrowRight', 12).x, 240);
  assert.equal(moveGallery({ x: -239, z: 0 }, 0, 'ArrowLeft', 12).x, -240);
  assert.equal(moveGallery({ x: 0, z: -89 }, 0, 'ArrowUp', 12).z, -90);
  assert.equal(moveGallery({ x: 0, z: 239 }, 0, 'ArrowDown', 12).z, 240);
});
