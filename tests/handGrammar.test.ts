import assert from 'node:assert/strict';
import test from 'node:test';
import { createHandGrammar, filterHandSample, WRIST_ALPHA, type HandSample } from '../src/core/handGrammar.js';
import { buildPieceDocument } from '../src/core/pieceDocument.js';
import vm from 'node:vm';

const sample: HandSample = { present: true, x: .5, y: .5, palmScale: .2, pinch: false, pinchRatio: 1 };
test('wrist EMA ignores jitter and preserves slow sweeps across the dead zone', () => {
  assert.ok(Math.abs(filterHandSample({ ...sample, x: .6 }, sample, WRIST_ALPHA).x - .522) < 1e-9);
  const step = createHandGrammar();
  step(sample, 0);
  for (let i = 1; i < 100; i++) assert.equal(step({ ...sample, x: .5 + (i % 2 ? .003 : -.003) }, i*16).x, 0);
  let total = 0;
  for (let i = 100; i < 150; i++) total += step({ ...sample, x: .5 + (i-100)*.002 }, i*16).x;
  assert.ok(total > .07);
});
test('pinch hysteresis tolerates one missing sample during dwell and release stops immediately', () => {
  const step = createHandGrammar();
  const pinch = { ...sample, pinch: true, pinchRatio: .4, pointing: true };
  assert.equal(step(pinch, 0).state, 'candidate');
  assert.equal(step({ ...pinch, present: false }, 60).state, 'candidate');
  assert.equal(step({ ...pinch, pinchRatio: .55 }, 160).state, 'locked');
  assert.equal(step({ ...pinch, x: .9, pinchRatio: .55 }, 180).gesture, 'Move');
  const zoom = step({ ...pinch, palmScale: .22 }, 200);
  assert.equal(zoom.gesture, 'Zoom'); assert.ok(zoom.zoom > 0); assert.equal(zoom.x, 0);
  const release = step({ ...sample, pinchRatio: .7 }, 210);
  assert.equal(release.state, 'idle'); assert.equal(release.x, 0); assert.equal(release.zoom, 0);
  assert.equal(step(sample, 230).x, 0);
});
test('sandbox steering script runs with the serialized grammar', () => {
  const doc = buildPieceDocument({ title: 'test', worldSteering: true, version: { htmlCode: '', cssCode: '', generatedCode: '' } });
  const script = doc.match(/<script>([\s\S]*?)<\/script>/)![1]!;
  const events: Record<string, (event: unknown) => void> = {};
  const parent = { postMessage() {} };
  vm.runInNewContext(script, { window: { addEventListener: (name: string, fn: (event: unknown) => void) => { events[name] = fn; } },
    parent, document: { querySelector: () => null }, performance: { now: () => 0 }, requestAnimationFrame: () => {} });
  assert.doesNotThrow(() => events.message!({ source: parent, data: { type: 'augmentrart:hand', present: true, x: .5, y: .5, palmScale: .2, pinch: false } }));
});

test('pose is held through a pinch, palm changes preserve travel and gaps preserve only the lock', () => {
  const step = createHandGrammar();
  const pinch = { ...sample, pinch: true, pinchRatio: .4, pointing: true };
  step(pinch, 0); step(pinch, 160);
  const moved = step({ ...pinch, x: .9, pointing: false, palmScale: .204 }, 180);
  assert.equal(moved.gesture, 'Zoom');
  const follow = step({ ...pinch, x: .9, pointing: false, palmScale: .204 }, 196);
  assert.equal(follow.gesture, 'Move'); assert.ok(follow.x > 0);
  const gap = step({ ...pinch, present: false }, 396);
  assert.equal(gap.state, 'locked'); assert.equal(gap.x, 0); assert.equal(gap.zoom, 0);
  assert.equal(step({ ...pinch, x: .9, pointing: false, palmScale: .204 }, 396).gesture, 'Move');
  assert.equal(step({ ...pinch, present: false }, 647).state, 'idle');
  assert.equal(step(pinch, 650).state, 'candidate');
});
test('orbit pose is captured at pinch start and remains through dwell and lock', () => {
  const step = createHandGrammar();
  step({ ...sample, pointing: false }, 0);
  const pinch = { ...sample, pinch: true, pinchRatio: .4, pointing: false };
  step(pinch, 16);
  assert.equal(step({ ...pinch, pointing: true }, 176).gesture, 'Orbit');
  assert.equal(step({ ...pinch, pointing: true }, 192).gesture, 'Orbit');
  assert.equal(step({ ...sample, pinchRatio: 1 }, 208).gesture, null);
});
