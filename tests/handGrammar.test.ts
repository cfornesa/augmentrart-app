import assert from 'node:assert/strict';
import test from 'node:test';
import { createHandGrammar, type HandSample } from '../src/core/handGrammar.js';
import { buildPieceDocument } from '../src/core/pieceDocument.js';
import vm from 'node:vm';

const sample: HandSample = { present: true, x: .5, y: .5, palmScale: .2, pinch: false };
test('look, dwell, lock, release and loss stop on the same sample', () => {
  const step = createHandGrammar();
  assert.equal(step(sample, 0).state, 'look');
  assert.ok(step({ ...sample, x: .6 }, 10).x > 0);
  const pinch = { ...sample, pinch: true };
  assert.equal(step(pinch, 20).state, 'candidate');
  assert.equal(step(pinch, 419).state, 'candidate');
  assert.equal(step(pinch, 420).state, 'locked');
  assert.deepEqual(step({ ...pinch, x: .51, palmScale: .201 }, 430), { x: 0, y: 0, zoom: 0, state: 'locked' });
  const moved = step({ ...pinch, x: 1, y: 0, palmScale: .4 }, 440);
  assert.equal(moved.x, 1); assert.equal(moved.y, -1); assert.equal(moved.zoom, 1);
  assert.ok(step({ ...pinch, palmScale: .15 }, 450).zoom < 0);
  assert.deepEqual(step(sample, 460), { x: 0, y: 0, zoom: 0, state: 'idle' });
  step(pinch, 500); step(pinch, 900);
  assert.deepEqual(step({ ...pinch, present: false }, 910), { x: 0, y: 0, zoom: 0, state: 'idle' });
  step(pinch, 1000);
  assert.equal(step(sample, 1010).state, 'idle');
});
test('sandbox steering script runs with the serialized grammar', () => {
  const doc = buildPieceDocument({ title: 'test', worldSteering: true, version: { htmlCode: '', cssCode: '', generatedCode: '' } });
  const script = doc.match(/<script>([\s\S]*?)<\/script>/)![1]!;
  const events: Record<string, (event: unknown) => void> = {};
  const parent = {};
  vm.runInNewContext(script, { window: { addEventListener: (name: string, fn: (event: unknown) => void) => { events[name] = fn; } },
    parent, document: { querySelector: () => null }, performance: { now: () => 0 }, requestAnimationFrame: () => {} });
  assert.doesNotThrow(() => events.message!({ source: parent, data: { type: 'augmentrart:hand', present: true, x: .5, y: .5, palmScale: .2, pinch: false } }));
});
