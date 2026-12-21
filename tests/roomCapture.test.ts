import test from 'node:test';
import assert from 'node:assert/strict';
import { roomCaptureRoute, replaceSceneFrames, cloneRoomScene } from '../src/web/components/WallOverlay.js';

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

test('capture composition excludes the readout while preserving the live scene and its controls', () => {
  class SceneNode {
    style = { setProperty() {} };
    constructor(public name: string, public children: SceneNode[] = []) {}
    cloneNode(): SceneNode { return new SceneNode(this.name, this.children.map(child => child.cloneNode())); }
    querySelectorAll(selector: string): SceneNode[] {
      return this.children.flatMap(child => [
        ...(selector === '*' || child.name === selector ? [child] : []),
        ...child.querySelectorAll(selector)
      ]);
    }
    remove(): void { this.removed = true; }
    removed = false;
  }
  // Model removal from the cloned tree, as the DOM does.
  const originalStyle = globalThis.getComputedStyle;
  Object.defineProperty(globalThis, 'getComputedStyle', { configurable: true, value: () => ({ length: 0 }) });
  const scene = new SceneNode('scene', [new SceneNode('wall'), new SceneNode('controls'),
    new SceneNode('.room-hand-readout'), new SceneNode('iframe')]);
  try {
    const copy = cloneRoomScene(scene as unknown as HTMLElement) as unknown as SceneNode;
    assert.deepEqual(copy.children.filter(node => !node.removed).map(node => node.name), ['wall', 'controls', 'iframe']);
    assert.equal(scene.children[2]?.removed, false);
    assert.notEqual(copy.children[0], scene.children[0]);
  } finally {
    if (originalStyle === undefined) Reflect.deleteProperty(globalThis, 'getComputedStyle');
    else Object.defineProperty(globalThis, 'getComputedStyle', { configurable: true, value: originalStyle });
  }
});

test('a missing live frame does not refuse the room image', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile('src/web/components/WallOverlay.tsx', 'utf8');
  assert.match(source, /if \(inlined\.includes\(false\)\) return null;/);
  assert.doesNotMatch(source, /images\.includes\(null\)/);
});
