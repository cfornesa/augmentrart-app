import test from 'node:test';
import assert from 'node:assert/strict';
import { HandLandmarker } from '@mediapipe/tasks-vision';
import { createHandReadout, sharedTracking } from '../src/web/sharedTracking.js';

test('readout uses a rolling second of frames and session sample counts', () => {
  const readout = createHandReadout(() => 'CPU');
  for (let i = 0; i <= 60; i++) readout.sample(true, i * 1000 / 60);
  readout.sample(false, 1001); readout.sample(true, 1002);
  const snapshot = readout.snapshot(.15, 12.375, 1002);
  assert.ok(snapshot.fps > 59 && snapshot.fps < 63);
  assert.equal(snapshot.absentPercent, 100 / 63);
  assert.equal(snapshot.delegate, 'CPU');
  assert.ok(Object.isFrozen(snapshot));
  assert.equal(readout.snapshot(0, 0, 1400).fps, 0);
  readout.reset();
  assert.equal(readout.snapshot(0, 0).absentPercent, 0);
  assert.equal(readout.snapshot(0, 0).fps, 0);
});

test('a failed tracking tick stops and a later subscription restarts', async () => {
  const originalCreate = HandLandmarker.createFromOptions;
  const originalDocument = globalThis.document;
  const originalCancel = globalThis.cancelAnimationFrame;
  const originalWarn = console.warn;
  let tick: (() => void) | undefined;
  let starts = 0, closes = 0, warnings: string[] = [];
  const videos: { srcObject: unknown }[] = [];
  HandLandmarker.createFromOptions = (async () => {
    starts++;
    return { detectForVideo() { throw Error('tracking failure'); }, close() { closes++; } };
  }) as unknown as typeof originalCreate;
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement() {
    const video = { srcObject: null, readyState: 2, currentTime: 1, play: async () => {},
      requestVideoFrameCallback(fn: () => void) { tick = fn; return 1; },
      cancelVideoFrameCallback() { tick = undefined; } };
    videos.push(video); return video;
  } } });
  globalThis.cancelAnimationFrame = () => {};
  console.warn = line => { warnings.push(String(line)); };
  try {
    const stream = {} as MediaStream;
    const assets = { wasm: '', model: '', loader: 'loader', binary: 'binary' };
    const release = await sharedTracking.subscribe(stream, assets, () => {});
    assert.ok(tick);
    tick();
    assert.equal(closes, 1);
    assert.equal(videos[0]?.srcObject, null);
    assert.deepEqual(warnings, ['Hand tracking stopped. Start the camera again.']);
    const releaseAgain = await sharedTracking.subscribe(stream, assets, () => {});
    assert.equal(starts, 2);
    release(); releaseAgain();
  } finally {
    HandLandmarker.createFromOptions = originalCreate;
    Object.defineProperty(globalThis, 'document', { configurable: true, value: originalDocument });
    globalThis.cancelAnimationFrame = originalCancel;
    console.warn = originalWarn;
  }
});
