import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MovementCross, ZoomSlider, IconButton } from '../src/web/components/scheme/index.js';

test('the immersive cross exposes four directions and no float controls', () => {
  const html = renderToStaticMarkup(createElement(MovementCross, {
    onPressStart: () => {}, onPressEnd: () => {},
  }));
  for (const name of ['Forward', 'Back', 'Left', 'Right']) assert.match(html, new RegExp('aria-label="' + name + '"'));
  assert.doesNotMatch(html, /Float/);
});

test('scheme controls without actions do not render dead buttons or sliders', () => {
  assert.equal(renderToStaticMarkup(createElement(IconButton, { name: 'Unavailable', icon: 'x' })), '');
  assert.equal(renderToStaticMarkup(createElement(ZoomSlider, { value: .5 })), '');
});

test('world steering accepts arrows and leaves piano keys alone', async () => {
  const { readFile } = await import('node:fs/promises');
  const viewer = await readFile('src/web/features/viewer/PieceViewer.tsx', 'utf8');
  assert.match(viewer, /return isDirection\(key\) \? key : null;/);
  assert.match(viewer, /const isDirection[\s\S]*?'ArrowUp'[\s\S]*?'ArrowDown'/);
});
