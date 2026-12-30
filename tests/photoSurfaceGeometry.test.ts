import test from 'node:test';
import assert from 'node:assert/strict';
import { addMark, createSession, selectionBounds, moveSelection, transformSelection, colourSelection, undo, redo, validDrawingData, defaultBackground } from '../src/core/photoDrawingSession.js';

const size = { width: 200, height: 150 };
const rectangle = { kind: 'rectangle' as const, points: [{ x: 20, y: 20 }, { x: 60, y: 50 }], width: 2, colour: '#112233' };
const pencil = { kind: 'pencil' as const, points: [{ x: 80, y: 30 }, { x: 100, y: 60 }], width: 2, colour: '#445566' };

test('selection moves marks and base together with reversible bounds', () => {
  let s = { ...createSession([], true), baseInk: { x: 10, y: 10, width: 20, height: 20 } };
  s = addMark(s, rectangle) as typeof s;
  const moved = moveSelection(s, [0, 1], 25, 15, size);
  assert.deepEqual(moved.marks[0]!.points[0], { x: 45, y: 35 });
  assert.deepEqual(moved.baseTransform, { x: 25, y: 15, ...size });
  assert.deepEqual(undo(moved).marks, s.marks);
  assert.deepEqual(redo(undo(moved)).baseTransform, moved.baseTransform);
});

test('resize shared bounds scales points and masks in one undo', () => {
  let s = addMark(addMark(createSession(), rectangle), pencil);
  const b = selectionBounds(s, [1, 2], size)!;
  const resized = transformSelection(s, [1, 2], b, { ...b, width: b.width * 1.5, height: b.height * 1.5 }, size);
  assert.equal(resized.marks[1]!.points[1]!.x, b.x + (100 - b.x) * 1.5);
  assert.deepEqual(undo(resized).marks, s.marks);
  const bounded = moveSelection(s, [1, 2], 500, 500, size);
  const end = selectionBounds(bounded, [1, 2], size)!;
  assert.ok(end.x + end.width <= size.width && end.y + end.height <= size.height);
});

test('colour changes only selected marks, excluding the base, in one undo', () => {
  const s = addMark(addMark(createSession([], true), rectangle), pencil);
  const next = colourSelection(s, [0, 2], '#abcdef');
  assert.equal(next.marks[0]!.colour, '#112233');
  assert.equal(next.marks[1]!.colour, '#abcdef');
  assert.deepEqual(undo(next).marks, s.marks);
  assert.ok(validDrawingData({ ...next, background: defaultBackground }));
});
