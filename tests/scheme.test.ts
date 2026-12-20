import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { IconButton, ButtonGroup, MovementCross, ZoomSlider, SettingsPanel, PanelSection, PanelRow, Toast } from '../src/web/components/scheme/index.js';

const noop = () => {};

test('icon buttons and groups render names, focus words and only live actions', () => {
  const icon = h('svg', { viewBox: '0 0 24 24' });
  assert.equal(renderToStaticMarkup(h(IconButton, { name: 'Sound', icon })), '');
  const html = renderToStaticMarkup(h(ButtonGroup, { side: 'right', children: h(IconButton, { name: 'Sound', icon, onClick: noop, pressed: true }) }));
  assert.match(html, /scheme-button-group--right/);
  assert.match(html, /aria-label="Sound"/);
  assert.match(html, /aria-pressed="true"/);
  assert.match(html, /scheme-icon-label[^>]*>Sound/);
});

test('cross names directions and omits controls without handlers', () => {
  const empty = renderToStaticMarkup(h(MovementCross, {}));
  assert.doesNotMatch(empty, /<button/);
  assert.doesNotMatch(renderToStaticMarkup(h(MovementCross, { onPressStart: noop })), /<button/);
  const html = renderToStaticMarkup(h(MovementCross, { onPressStart: noop, onPressEnd: noop }));
  assert.equal((html.match(/<button/g) ?? []).length, 4);
  for (const name of ['Forward', 'Back', 'Left', 'Right']) assert.ok(html.includes(`aria-label="${name}"`));
  assert.doesNotMatch(html, /Float|Turn/);
  const floats = renderToStaticMarkup(h(MovementCross, { floatUp: { onPressStart: noop, onPressEnd: noop } }));
  assert.match(floats, /aria-label="Float up"/);
  assert.doesNotMatch(floats, /Float down/);
});

test('zoom, panel sections and toast expose their semantics', () => {
  assert.equal(renderToStaticMarkup(h(ZoomSlider, { value: 0.5 })), '');
  assert.match(renderToStaticMarkup(h(ZoomSlider, { value: 0.5, onChange: noop })), /type="range" aria-label="Zoom" min="0" max="1"/);
  assert.equal(renderToStaticMarkup(h(SettingsPanel, { open: false, onClose: noop })), '');
  const panel = renderToStaticMarkup(h(SettingsPanel, { open: true, onClose: noop, instrumentSlot: { current: null },
    children: h(PanelSection, { title: 'Sound', children: h(PanelRow, { name: 'Mute', children: h('input', { type: 'checkbox' }) }) }) }));
  assert.match(panel, /<h3>Sound<\/h3>/);
  assert.match(panel, /<label[^>]*><span>Mute<\/span>/);
  assert.match(panel, /scheme-instrument-slot/);
  assert.match(renderToStaticMarkup(h(Toast, { message: 'Ready' })), /role="status" aria-live="polite"/);
});
