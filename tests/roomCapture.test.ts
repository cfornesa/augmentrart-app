import test from 'node:test';
import assert from 'node:assert/strict';
import { roomCaptureRoute, replaceSceneFrames } from '../src/web/components/WallOverlay.js';

test('room and exhibit screenshots follow the open view', () => {
  assert.equal(roomCaptureRoute(null), 'room');
  assert.equal(roomCaptureRoute(0), 'exhibit');
  assert.equal(roomCaptureRoute(3), 'exhibit');
});

test('scene replaces each frame in order, retaining its style and empty slots', () => {
  const replacements: { tag: string; style: { cssText: string }; attrs: Record<string, string> }[] = [];
  const frames = ['width: 20px', 'width: 30px'].map(cssText => ({
    style: { cssText }, replaceWith(node: typeof replacements[number]) { replacements.push(node); }
  }));
  const previous = globalThis.document;
  Object.defineProperty(globalThis, 'document', { configurable: true, value: {
    createElement(tag: string) { return { tag, style: { cssText: '' }, attrs: {} as Record<string, string>,
      setAttribute(key: string, value: string) { this.attrs[key] = value; } }; }
  } });
  try {
    replaceSceneFrames({ querySelectorAll: () => frames } as unknown as HTMLElement, ['data:image/png;base64,AA==', null]);
    assert.deepEqual(replacements.map(n => [n.tag, n.style.cssText, n.attrs]), [
      ['img', 'width: 20px', { src: 'data:image/png;base64,AA==', alt: '' }],
      ['div', 'width: 30px', {}]
    ]);
  } finally {
    if (previous === undefined) Reflect.deleteProperty(globalThis, 'document');
    else Object.defineProperty(globalThis, 'document', { configurable: true, value: previous });
  }
});
