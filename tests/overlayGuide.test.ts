import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { adjacentPiece } from '../src/web/components/WallOverlay.js';
import { HandGuideButton, handSteps } from '../src/web/components/HandGuide.js';

test('exhibit navigation steps and stops at both ends', () => {
  assert.equal(adjacentPiece(0, -1, 3), 0);
  assert.equal(adjacentPiece(1, -1, 3), 0);
  assert.equal(adjacentPiece(1, 1, 3), 2);
  assert.equal(adjacentPiece(2, 1, 3), 2);
  assert.equal(adjacentPiece(0, 1, 1), 0);
});

test('guide has five real steps and its opener does not activate a camera', () => {
  assert.deepEqual(handSteps.map(step => step.title), ['Look', 'Move', 'Orbit', 'Zoom', 'Stop safely']);
  assert.match(handSteps[1]!.text, /Move up or down.*sideways/);
  assert.match(handSteps[2]!.text, /circle the focused piece/);
  const markup = renderToStaticMarkup(createElement(HandGuideButton));
  assert.match(markup, /Hand gesture guide/);
  assert.doesNotMatch(markup, /camera|video|Start camera/i);
});
