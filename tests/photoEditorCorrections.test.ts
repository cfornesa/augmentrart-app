import assert from 'node:assert/strict';
import test from 'node:test';
import { addFolder, addMark, copyLayers, createSession, pasteLayers, renameLayer, undo, redo, validDrawingData } from '../src/core/photoDrawingSession.js';

test('layer names persist, reject blanks and base, and undo once', () => {
  const initial = addFolder(addMark(createSession([], true), { kind: 'rectangle', points: [{x: 2,y: 2},{x: 20,y: 20}], colour: '#ff0000', width: 2 }));
  const renamed = renameLayer(initial, 1, '  Sun  ');
  assert.equal(renamed.marks[0]?.name, 'Sun');
  assert.equal(undo(renamed).marks[0]?.name, undefined);
  assert.equal(redo(undo(renamed)).marks[0]?.name, 'Sun');
  assert.equal(renameLayer(renamed, 1, '  '), renamed);
  assert.equal(renameLayer(renamed, 0, 'Base'), renamed);
  const folder = renameLayer(renamed, 'folder-1', 'Group');
  assert.equal(folder.folders?.[0]?.name, 'Group');
  assert.ok(validDrawingData({ ...folder, background: { colour: '#ffffff', opacity: 100 } }));
});
test('paste copies shapes and base as a picture in one history step', () => {
  const initial = addMark(createSession([], true), { kind: 'line', points: [{x: 20,y: 20},{x: 40,y: 40}], colour: '#ff0000', width: 2 });
  const clip = copyLayers(initial, [0,1], { width: 100, height: 100 });
  const {session, selected} = pasteLayers(initial, clip);
  assert.deepEqual(selected, [2,3]);
  assert.equal(session.marks[1]?.kind, 'picture');
  assert.deepEqual(session.marks[1]?.points[0], {x: 10,y: 10});
  assert.equal(undo(session).marks.length, 1);
  assert.equal(redo(undo(session)).marks.length, 3);
});
