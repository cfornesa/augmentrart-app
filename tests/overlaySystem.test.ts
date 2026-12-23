import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { floatAmount, MovementCross, TURN_REPEAT_MS } from '../src/web/components/scheme/MovementCross.js';
import { ExhibitScreenshotControl, OverlayDialogPanel } from '../src/web/components/WallOverlay.js';

test('float speed follows hold length and caps', () => {
  assert.equal(floatAmount(0), 1);
  assert.equal(floatAmount(600), 2);
  assert.equal(floatAmount(1800), 4);
  assert.equal(floatAmount(10000), 4);
});

test('view movement exposes named overlay controls', () => {
  const action = () => {};
  const html = renderToStaticMarkup(h(MovementCross, { onPressStart: action, onPressEnd: action,
    turnLeft: action, turnRight: action, reset: action,
    floatUp: { onPressStart: action, onPressEnd: action }, floatDown: { onPressStart: action, onPressEnd: action } }));
  for (const name of ['Forward', 'Back', 'Left', 'Right', 'Turn left', 'Turn right', 'Reset view', 'Float up', 'Float down'])
    assert.ok(html.includes(`aria-label="${name}"`), name);
});

test('dialog shell exposes its name and close control', () => {
  const html = renderToStaticMarkup(h(OverlayDialogPanel, { title: 'Download', close() {}, children: 'Options' }));
  assert.match(html, /role="dialog" aria-label="Download"/);
  assert.match(html, /aria-label="Close Download"/);
});

test('turn repeat uses the piece cadence', () => assert.equal(TURN_REPEAT_MS, 90));

test('exhibit screenshot control announces capture progress and failure', () => {
  const render = (capturing: boolean, captureFailed: boolean) => renderToStaticMarkup(
    h(ExhibitScreenshotControl, { capture() {}, capturing, captureFailed }));
  assert.match(render(true, false), /<span role="status">Taking picture…<\/span>/);
  assert.match(render(false, true), /<span role="status">No picture could be taken\.<\/span>/);
  assert.doesNotMatch(render(false, false), /role="status"/);
});
