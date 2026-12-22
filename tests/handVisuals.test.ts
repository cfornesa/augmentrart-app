import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HandIllustration, handSteps } from '../src/web/components/HandGuide.js';
import { HandStatusPill } from '../src/web/components/scheme/Toast.js';
import { readFileSync } from 'node:fs';

test('persistent pill follows status and names the active gesture', () => {
  const pill = (status: 'off' | 'preparing' | 'ready', gesture?: string) => renderToStaticMarkup(createElement(HandStatusPill, { status, gesture }));
  assert.equal(pill('off'), '');
  assert.match(pill('preparing'), /PREPARING HAND STEERING/);
  assert.match(pill('ready', 'Move'), />Move</);
  assert.doesNotMatch(pill('ready', 'Move'), /READY/);
  assert.match(pill('ready'), /NO HAND SEEN/);
  assert.match(pill('ready', 'ready'), /HAND STEERING READY/);
});
test('guide has five distinct hand illustrations in order', () => {
  assert.deepEqual(handSteps.map(s => s.title), ['Look', 'Move', 'Orbit', 'Zoom', 'Stop safely']);
  const visuals = handSteps.map((s, step) => {
    const svg = renderToStaticMarkup(createElement(HandIllustration, { step }));
    assert.ok(svg.includes(s.title + ' hand illustration')); return svg;
  });
  assert.equal(new Set(visuals).size, 5);
});
test('room feed is hosted in the scene outside the transformed world', () => {
  const room = readFileSync('src/web/features/rooms/CollectionRoom.tsx', 'utf8');
  const css = readFileSync('src/web/styles.css', 'utf8');
  assert.match(room, /className="room-camera-wall" ref=\{setCameraWall\}/);
  assert.match(css, /\.room-scene > \.room-camera-wall\s*\{/);
});
