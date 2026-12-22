import test from 'node:test';
import assert from 'node:assert/strict';
import { roomCaptureRoute } from '../src/web/components/WallOverlay.js';
import { clipEye, facesViewer, farToNear } from '../src/web/features/rooms/roomPicture.js';

test('room and exhibit screenshots follow the open view', () => {
  assert.equal(roomCaptureRoute(null), 'room');
  assert.equal(roomCaptureRoute(0), 'exhibit');
  assert.equal(roomCaptureRoute(3), 'exhibit');
});

test('planes behind the eye are discarded and crossing edges are clipped', () => {
  const a = { x: 0, y: 0, z: 0, u: 0, v: 0, w: 1 };
  const b = { x: 10, y: 0, z: 900, u: 1, v: 0, w: -1 };
  const c = { x: 0, y: 10, z: 0, u: 0, v: 1, w: 1 };
  assert.deepEqual(clipEye([b, b, b]), []);
  assert.deepEqual(clipEye([a, c]), [a, c]);
  const clipped = clipEye([a, b, c]);
  assert.equal(clipped.length, 4);
  assert.equal(clipped[1]?.w, .05);
  assert.equal(clipped[2]?.w, .05);
  assert.ok(Math.abs(clipped[1]!.u - .475) < 1e-8);
});

test('front-facing slots can carry pictures and labels', () => {
  const corners = [[0,0],[10,0],[10,10],[0,10]].map(([x,y]) => ({ x: x!, y: y!, z: 0, u: 0, v: 0, w: 1 }));
  assert.equal(facesViewer(corners), true);
});

test('back-facing and behind-eye slots cannot carry labels', () => {
  const corners = [[0,0],[10,0],[10,10],[0,10]].map(([x,y]) => ({ x: x!, y: y!, z: 0, u: 0, v: 0, w: 1 }));
  assert.equal(facesViewer(corners.reverse()), false);
  assert.equal(facesViewer(corners.map(p => ({ ...p, w: -1 }))), false);
});

test('surfaces paint from far to near, preserving equal-depth order', () => {
  const planes = [{ depth: 8, name: 'picture' }, { depth: -20, name: 'wall' }, { depth: 8, name: 'label' }];
  assert.deepEqual(planes.sort(farToNear).map(p => p.name), ['wall', 'picture', 'label']);
});

test('the back wall paints before its slots even when its centre is nearer', () => {
  const planes = [
    { depth: -700, kind: 'frame' }, { depth: -500, kind: 'wall' },
    { depth: -700, kind: 'title' }, { depth: -900, kind: 'frame' },
  ];
  assert.deepEqual(planes.sort(farToNear).map(p => [p.kind, p.depth]), [
    ['wall', -500], ['frame', -900], ['frame', -700], ['title', -700],
  ]);
});
