import test from 'node:test';
import assert from 'node:assert/strict';
import { addMark, eraseDrawing, clearMarks, createSession, hitMark, moveMark, redo, undo, markBounds } from '../src/core/photoDrawingSession.js';

const rectangle = { kind: 'rectangle' as const, points: [{ x: 10, y: 10 }, { x: 50, y: 40 }], colour: '#ff0000', width: 2 };
const pencil = { kind: 'pencil' as const, points: [{ x: 70, y: 10 }, { x: 90, y: 30 }], colour: '#000000', width: 4 };

test('session selects shapes and freehand strokes, and moves without mutating history', () => {
  let s = addMark(createSession(), rectangle);
  assert.equal(hitMark(s.marks, { x: 30, y: 10 }, 2), 0);
  assert.equal(hitMark(s.marks, { x: 30, y: 25 }, 2), 0);
  s = addMark(s, pencil);
  assert.equal(hitMark(s.marks, { x: 80, y: 20 }, 2), 1);
  s = moveMark(s, 1, 10, 5);
  assert.deepEqual(markBounds(s.marks[1]!), { x: 78, y: 13, width: 24, height: 24 });
  assert.deepEqual(undo(s).marks[1], addMark(addMark(createSession(), rectangle), pencil).marks[1]);
  assert.deepEqual(redo(undo(s)).marks, s.marks);
});

test('erase, clear and branching are reversible, and history stops at the empty session', () => {
  let s = addMark(createSession(), rectangle);
  s = eraseDrawing(s, { points: [{ x: 30, y: 10 }], width: 20 });
  assert.equal(hitMark(s.marks, { x: 80, y: 20 }, 2), null);
  assert.equal(undo(s).marks.length, 1);
  s = clearMarks(s);
  assert.equal(s.marks.length, 0);
  assert.equal(undo(s).marks.length, 1);
  s = addMark(undo(s), pencil);
  assert.equal(redo(s), s);
  while (undo(s) !== s) s = undo(s);
  assert.equal(s.marks.length, 0);
});

test('an erased portion cannot be selected while a later mark remains selectable', () => {
  let s = addMark(createSession(), rectangle);
  s = eraseDrawing(s, { points: [{ x: 30, y: 10 }], width: 20 });
  assert.equal(hitMark(s.marks, { x: 30, y: 10 }, 1), null);
  s = addMark(s, rectangle);
  assert.equal(hitMark(s.marks, { x: 30, y: 10 }, 1), 1);
});

test('folders, base placement and stack steps share reversible drawing history', async () => {
  const { addFolder, deleteFolder, folderOf, layerOrder, placeLayer, stepLayer, validDrawingData, defaultBackground } =
    await import('../src/core/photoDrawingSession.js');
  let s = addMark(addMark(createSession([], true), rectangle), pencil);
  s = addFolder(s);
  const folder = s.folders![0]!.id;
  s = placeLayer(s, 1, folder);
  s = placeLayer(s, 0, folder, 1, false);
  assert.equal(folderOf(s, 0), folder);
  assert.equal(folderOf(s, 1), folder);
  assert.deepEqual(layerOrder(s), [2, 0, 1]);
  const moved = stepLayer(s, 0, 1);
  assert.deepEqual(layerOrder(moved), [2, 1, 0]);
  assert.deepEqual(layerOrder(undo(moved)), [2, 0, 1]);
  const removed = deleteFolder(s, folder);
  assert.equal(folderOf(removed, 0), undefined);
  assert.equal(folderOf(removed, 1), undefined);
  assert.equal(removed.marks.length, 2);
  assert.equal(undo(removed).folders!.length, 1);
  const record = { marks: s.marks, baseErase: [], baseHidden: false, background: defaultBackground,
    folders: s.folders, layerOrder: s.layerOrder, baseFolderId: s.baseFolderId };
  assert.equal(validDrawingData(record), true);
  assert.equal(validDrawingData({ ...record, baseFolderId: 'missing' }), false);
  assert.equal(validDrawingData({ ...record, layerOrder: [1, 1, 2] }), false);
  assert.equal(validDrawingData({ marks: [], baseErase: [], baseHidden: false, background: defaultBackground }), true);
});

test('layer opacity previews form one undo step and old layers default to full strength', async () => {
  const { addFolder, layerOpacity, setLayerOpacity, validDrawingData } = await import('../src/core/photoDrawingSession.js');
  let s = addFolder(addMark(createSession([], true), rectangle));
  for (const key of [0, 1, 'folder-1']) {
    assert.equal(layerOpacity(s, key), 100);
    const start = s;
    const preview = setLayerOpacity(start, key, 65, false);
    assert.equal(preview.past.length, start.past.length);
    s = setLayerOpacity(start, key, 40);
    assert.equal(layerOpacity(s, key), 40);
    assert.equal(layerOpacity(undo(s), key), 100);
    assert.equal(layerOpacity(redo(undo(s)), key), 40);
  }
  const data = { marks: s.marks, folders: s.folders, baseOpacity: s.baseOpacity,
    baseErase: [], baseHidden: false, background: { colour: '#ffffff', opacity: 100 } };
  assert.equal(validDrawingData(data), true);
  for (const bad of [-1, 101, 1.5, null, '40']) {
    assert.equal(validDrawingData({ ...data, baseOpacity: bad }), false);
    assert.equal(validDrawingData({ ...data, marks: [{ ...s.marks[0], opacity: bad }] }), false);
    assert.equal(validDrawingData({ ...data, folders: [{ ...s.folders![0], opacity: bad }] }), false);
  }
});

test('folder root ordering survives undo and rejects stale references', async () => {
  const { addFolder, moveRoot, rootRows, deleteFolder, validDrawingData } = await import('../src/core/photoDrawingSession.js');
  const start = addFolder(addMark(createSession([], true), rectangle));
  const rows = rootRows(start);
  const moved = moveRoot(start, 'folder-1', 0, false);
  assert.equal(rootRows(moved).at(-1), 'folder-1');
  assert.deepEqual(rootRows(undo(moved)), rows);
  const removed = deleteFolder(moved, 'folder-1');
  const data = { marks: removed.marks, folders: removed.folders, rootOrder: removed.rootOrder,
    baseErase: [], baseHidden: false, background: { colour: '#ffffff', opacity: 100 } };
  assert.equal(validDrawingData(data), true);
  assert.equal(validDrawingData({ ...data, rootOrder: ['folder-1'] }), false);
});
