import test from 'node:test';
import assert from 'node:assert/strict';
import { isViewFullscreen, requestViewFullscreen } from '../src/web/components/WallOverlay.js';

test('fullscreen follows the browser element through entry and platform exit', async () => {
  const view = {} as Element;
  let element: Element | null = null;
  assert.equal(isViewFullscreen(element, view), false);
  const granted = { requestFullscreen: async () => {} };
  assert.equal(await requestViewFullscreen(granted), true);
  assert.equal(isViewFullscreen(element, view), false);
  element = view;
  assert.equal(isViewFullscreen(element, view), true);
  assert.equal(isViewFullscreen(element, {} as Element), false);
  element = null;
  assert.equal(isViewFullscreen(element, view), false);
  assert.equal(isViewFullscreen(null, null), false);
});

test('refused and unsupported requests leave fullscreen inactive', async () => {
  const view = {} as Element;
  assert.equal(await requestViewFullscreen({ requestFullscreen: async () => { throw new Error('refused'); } }), false);
  assert.equal(await requestViewFullscreen(null), false);
  assert.equal(await requestViewFullscreen({} as Element), false);
  assert.equal(isViewFullscreen(null, view), false);
});
