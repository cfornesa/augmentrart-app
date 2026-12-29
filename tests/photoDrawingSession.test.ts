import test from 'node:test';
import assert from 'node:assert/strict';
import { addMark, clearMarks, createSession, hitMark, moveMark, redo, undo, markBounds } from '../src/core/photoDrawingSession.js';

const rectangle = { kind: 'rectangle' as const, points: [{ x: 10, y: 10 }, { x: 50, y: 40 }], colour: '#ff0000', width: 2 };
const pencil = { kind: 'pencil' as const, points: [{ x: 70, y: 10 }, { x: 90, y: 30 }], colour: '#000000', width: 4 };

test('session selects shapes and freehand strokes, and moves without mutating history', () => {
  let s = addMark(createSession(), rectangle);
  assert.equal(hitMark(s.marks, { x: 30, y: 10 }, 2), 0);
  assert.equal(hitMark(s.marks, { x: 30, y: 25 }, 2), null);
  s = addMark(s, pencil);
  assert.equal(hitMark(s.marks, { x: 80, y: 20 }, 2), 1);
  s = moveMark(s, 1, 10, 5);
  assert.deepEqual(markBounds(s.marks[1]!), { x: 78, y: 13, width: 24, height: 24 });
  assert.deepEqual(undo(s).marks[1], pencil);
  assert.deepEqual(redo(undo(s)).marks, s.marks);
});

test('erase, clear and branching are reversible, and history stops at the empty session', () => {
  let s = addMark(createSession(), rectangle);
  s = addMark(s, { ...pencil, kind: 'eraser' });
  assert.equal(hitMark(s.marks, { x: 80, y: 20 }, 2), null);
  assert.equal(undo(s).marks.length, 1);
  s = clearMarks(s);
  assert.equal(s.marks.length, 0);
  assert.equal(undo(s).marks.length, 2);
  s = addMark(undo(s), pencil);
  assert.equal(redo(s), s);
  while (undo(s) !== s) s = undo(s);
  assert.equal(s.marks.length, 0);
});

test('an erased portion cannot be selected while a later mark remains selectable', () => {
  const eraser = { kind: 'eraser' as const, points: [{ x: 10, y: 10 }, { x: 50, y: 10 }], colour: '#000000', width: 20 };
  const marks = [rectangle, eraser];
  assert.equal(hitMark(marks, { x: 30, y: 10 }, 1), null);
  assert.equal(hitMark([...marks, rectangle], { x: 30, y: 10 }, 1), 2);
});
