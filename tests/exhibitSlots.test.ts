import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { exhibitSlots } from '../src/core/exhibitSlots.js';
import { createSilentRoomController } from '../src/web/features/rooms/SilentRoomController.js';
import { initialRoomSound } from '../src/web/components/roomSound.js';
import { overlayKind } from '../src/web/components/roomKinds.js';

const slots = [{ id: 'a', x: -10, z: 0 }, { id: 'b', x: 10, z: 0 }, { id: 'c', x: 50, z: 0 }, { id: 'd', x: 90, z: 0 }];
test('room budgets, distance, wall-order ties and resting IDs', () => {
  for (const [width, count] of [[375,1],[767,1],[768,2],[1199,2],[1200,3],[1280,3]] as const) {
    const result = exhibitSlots(slots, { x: 0, z: 0 }, width);
    assert.equal(result.live.length, count);
    assert.deepEqual(result.live.slice(0, 2), ['a','b'].slice(0,count));
    assert.equal(result.resting.length, slots.length-count);
  }
  assert.deepEqual(exhibitSlots(slots, { x: 90, z: 0 }, 375), { live: ['d'], resting: ['a','b','c'] });
  assert.deepEqual(exhibitSlots([], { x: 0, z: 0 }, 1280), { live: [], resting: [] });
});
test('silent hand controller uses the grammar without sound imports', async () => {
  const source = await readFile('src/web/features/rooms/SilentRoomController.ts', 'utf8');
  const imports = [...source.matchAll(/from ['"]([^'"]+)['"]/g)].map(m => m[1]);
  assert.deepEqual(imports, ['../../../core/handGrammar.js', './movement.js']);
  const c = createSilentRoomController(), p = { x: 0, z: 0 };
  const sample = { present: true, x: .5, y: .5, palmScale: 1, pinch: true };
  c.sample(sample, 0); c.sample(sample, 401); c.sample({ ...sample, x: .75 }, 420);
  const x = ((0.25 * 2 - .04) / .96) * 10;
  for (const yaw of [0, 90, 180, 270, 37]) {
    const moved = c.step(p, yaw, { min: -1000, max: 1000 }, 10);
    const angle = yaw * Math.PI / 180;
    assert.ok(Math.abs(moved.x - Math.cos(angle) * x) < 1e-9);
    assert.ok(Math.abs(moved.z - Math.sin(angle) * x) < 1e-9);
  }
  c.sample(sample, 440);
  for (const yaw of [0, 90, 180, 270, 37]) assert.deepEqual(c.step(p, yaw, { min: -1000, max: 1000 }, 10), p);
  c.reset(); assert.deepEqual(c.step(p, 0, { min: -1000, max: 1000 }, 10), p);
});
test('room sound starts independently and overlay kinds preserve interactivity', () => {
  assert.notEqual(initialRoomSound(), initialRoomSound());
  const kind = (htmlCode: string) => overlayKind({ versionNumber: 1, htmlCode, cssCode: '', generatedCode: '' });
  assert.equal(kind('<svg></svg>'), 'preview');
  assert.equal(kind('function setup() { createCanvas(100, 100) }'), 'preview');
  assert.equal(kind('<a-scene></a-scene>'), 'interactive');
  assert.equal(kind('button.onclick = () => {}'), 'interactive');
});
test('resting wall slots render images without frames and all room frames are sandboxed', async () => {
  const wall = await readFile('src/web/features/rooms/CollectionRoom.tsx', 'utf8');
  const frame = await readFile('src/web/components/RoomPiece.tsx', 'utf8');
  assert.match(wall, /overlay === null && selection\.live\.includes\(piece\.slug\)\s*\? <RoomPiece/);
  assert.match(wall, /<img src=\{piece\.thumbnailUrl\}/);
  assert.match(frame, /sandbox="allow-scripts"/);
});
