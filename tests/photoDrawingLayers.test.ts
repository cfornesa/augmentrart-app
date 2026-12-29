import test from 'node:test';
import assert from 'node:assert/strict';
import { addMark, createSession, defaultBackground, deleteMarks, eraseDrawing, hideBase, hideMark, hitMark,
  markBounds, moveGroup, reorderMark, redo, undo, useLocalDrawing, validDrawingData } from '../src/core/photoDrawingSession.js';

const mark = { kind: 'line' as const, points: [{ x: 10, y: 10 }, { x: 30, y: 20 }], colour: '#123456', width: 2 };
test('group movement clamps a shared delta and moves masks; layer actions have history', () => {
  let s = addMark(createSession([], true), mark);
  s = eraseDrawing(s, { points: [{ x: 20, y: 15 }], width: 5 });
  s = addMark(s, { ...mark, points: [{ x: 60, y: 20 }, { x: 80, y: 30 }] });
  s = moveGroup(s, [0, 1], 50, 0, { width: 100, height: 100 });
  assert.equal(markBounds(s.marks[1]!).x + markBounds(s.marks[1]!).width, 100);
  assert.equal(s.marks[0]!.erase[0]!.points[0]!.x, 39);
  assert.equal(hitMark(s.marks, { x: 39, y: 15 }, 0), null);
  const original = s;
  s = reorderMark(s, 0, 1); s = hideMark(s, 1); s = hideBase(s); s = deleteMarks(s, [0], true);
  assert.equal(s.basePresent, false);
  for (let i = 0; i < 4; i++) s = undo(s);
  assert.deepEqual(s.marks, original.marks);
  assert.deepEqual(redo(s).marks[1], original.marks[0]);
});
test('Q10: a saved server revision including a clear wins; revision zero promotes local work', () => {
  assert.equal(useLocalDrawing(true, 1), false);
  assert.equal(useLocalDrawing(true, 7), false);
  assert.equal(useLocalDrawing(true, 0), true);
  assert.equal(useLocalDrawing(false, 7), true);
});
test('limits reject oversized records, strokes and total points', () => {
  const m = addMark(createSession(), mark).marks[0]!;
  const d = { marks: [m], baseErase: [], baseHidden: false, background: defaultBackground };
  assert.equal(validDrawingData(d), true);
  assert.equal(validDrawingData({ ...d, marks: Array.from({ length: 501 }, (_, i) => ({ ...m, id: i + 1 })) }), false);
  assert.equal(validDrawingData({ ...d, marks: [{ ...m, points: Array(5001).fill(mark.points[0]) }] }), false);
  assert.equal(validDrawingData({ ...d, baseErase: Array(5).fill({ points: Array(5000).fill(mark.points[0]), width: 1 }) }), false);
  assert.equal(validDrawingData({ ...d, marks: [{ ...m, extra: 'x'.repeat(530000) }] }), false);
});
