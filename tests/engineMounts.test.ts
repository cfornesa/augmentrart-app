import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { modeOf, capabilities } from '../src/core/pieceCapabilities.js';
import { buildPieceDocument } from '../src/core/pieceDocument.js';
import { APPROACH_DISTANCE, withinApproach } from '../src/core/exhibitSlots.js';

const version = (htmlCode: string) => ({ htmlCode, cssCode: '', generatedCode: '' });
test('engine profiles and interactive canvas fixture', () => {
  assert.equal(modeOf(version('<a-scene></a-scene>')), 'aframe');
  assert.equal(modeOf(version('THREE.Scene')), 'three');
  assert.equal(modeOf(version('<canvas></canvas><script>canvas.getContext("2d"); canvas.addEventListener("pointerdown", draw)</script>')), 'c2_interactive');
  assert.notEqual(modeOf(version('<canvas></canvas>')), 'c2_interactive');
  assert.equal(capabilities(version('<a-scene></a-scene>')).gyroscope, false);
  assert.equal(capabilities(version('<a-scene></a-scene>'), 'interactive', true, true).gyroscope, true);
  assert.equal(capabilities(version('THREE.Scene'), 'interactive', true, true).gyroscope, false);
  assert.equal(capabilities(version('<a-scene></a-scene>'), 'interactive', false, true).gyroscope, false);
});
test('approach includes the boundary and pauses beyond it', () => {
  const slot = { x: 0, z: 0 };
  assert.equal(withinApproach(slot, { x: APPROACH_DISTANCE, z: 0 }), true);
  assert.equal(withinApproach(slot, { x: APPROACH_DISTANCE + 1, z: 0 }), false);
});
test('frame animation pauses and resumes on a controlled clock', () => {
  const html = buildPieceDocument({ title: 'test', version: version(''), approachAnimation: true });
  const script = html.match(/<script>([\s\S]*?)<\/script>/)![1]!;
  let receive: (event: unknown) => void = () => {};
  let next = 0, count = 0;
  const jobs = new Map<number, (time: number) => void>();
  const parent = { postMessage() {} };
  const window = {
    requestAnimationFrame(cb: (time: number) => void) { jobs.set(++next, cb); return next; },
    cancelAnimationFrame(id: number) { jobs.delete(id); },
    addEventListener(_name: string, cb: typeof receive) { receive = cb; },
  };
  const document = { createElement: () => ({}), documentElement: { appendChild() {}, classList: { add() {}, toggle() {} } }, querySelectorAll: () => [] };
  vm.runInNewContext(script, { window, document, parent, Map });
  function tick(time: number) { const callbacks = [...jobs.values()]; jobs.clear(); callbacks.forEach(cb => cb(time)); }
  function play(value: boolean) { receive({ source: parent, data: { type: 'augmentrart:approach', play: value } }); }
  window.requestAnimationFrame(() => count++);
  tick(1); assert.equal(count, 0);
  play(true); tick(2); assert.equal(count, 1);
  window.requestAnimationFrame(() => count++);
  play(false); tick(3); assert.equal(count, 1);
  play(true); tick(4); assert.equal(count, 2);
});
