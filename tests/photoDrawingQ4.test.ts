import test from 'node:test';
import assert from 'node:assert/strict';
import { addMark, createSession, hitMark, moveMark, markBounds, eraseDrawing } from '../src/core/photoDrawingSession.js';

const rectangle = { kind: 'rectangle' as const, points: [{ x: 10, y: 10 }, { x: 50, y: 40 }], colour: '#ff0000', width: 2 };
test('Q4a: dragging keeps the whole mark reachable inside the canvas', () => {
  const s = moveMark(addMark(createSession(), rectangle), 0, -40, 0, { width: 100, height: 100 });
  assert.equal(markBounds(s.marks[0]!).x, 0);
});
test('Q4b: pressing inside a shape bounds grabs it', () => {
  assert.equal(hitMark(addMark(createSession(), rectangle).marks, { x: 30, y: 25 }, 2), 0);
});
test('Q4c: a mark moved onto an erased patch remains reachable', () => {
  let s = addMark(createSession(), rectangle);
  s = eraseDrawing(s, { points: [{ x: 30, y: 10 }], width: 20 });
  s = addMark(s, { ...rectangle, points: [{ x: 70, y: 10 }, { x: 110, y: 40 }] });
  s = moveMark(s, 1, -40, 0);
  assert.equal(hitMark(s.marks, { x: 40, y: 10 }, 2), 1);
});

test('Q4d: token function identity does not trigger drawing reload', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../src/web/features/photo/DrawingSurface.tsx', import.meta.url), 'utf8');
  const deps = source.match(/\}, \[endpoint, piece\.version\.htmlCode, signedIn, userId([^\]]*)\]\);/)?.[1];
  assert.equal(deps, '');
});
