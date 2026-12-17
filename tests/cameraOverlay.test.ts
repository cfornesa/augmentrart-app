import assert from 'node:assert/strict';
import test from 'node:test';
import { applyCameraOpacity, bindCameraOpacity, cameraPoint, defaultCameraOpacity } from '../src/web/features/instruments/InstrumentControls.js';

test('camera opacity defaults to the placement and the slider updates the video', () => {
  assert.equal(defaultCameraOpacity('overlay'), 35);
  assert.equal(defaultCameraOpacity('background'), 100);
  const video = { style: { opacity: '' } };
  const slider = Object.assign(new EventTarget(), { value: '35' });
  applyCameraOpacity(video, defaultCameraOpacity('overlay'));
  assert.equal(video.style.opacity, '0.35');
  bindCameraOpacity(slider, value => applyCameraOpacity(video, value));
  for (const [value, expected] of [['0', '0'], ['71', '0.71'], ['100', '1']]) {
    slider.value = value!;
    slider.dispatchEvent(new Event('input'));
    assert.equal(video.style.opacity, expected);
  }
});

test('hand points follow the mirrored cover crop across the surface', () => {
  assert.deepEqual(cameraPoint(0, 0, 640, 480, 640, 480), { x: 1, y: 0 });
  assert.deepEqual(cameraPoint(1, 1, 640, 480, 640, 480), { x: 0, y: 1 });
  assert.deepEqual(cameraPoint(.5, .5, 640, 480, 1280, 720), { x: .5, y: .5 });
  assert.deepEqual(cameraPoint(.125, .25, 640, 480, 240, 480), { x: 1, y: .25 });
  assert.deepEqual(cameraPoint(.875, .75, 640, 480, 240, 480), { x: 0, y: .75 });
  assert.deepEqual(cameraPoint(.5, .125, 640, 480, 1280, 720), { x: .5, y: 0 });
  assert.deepEqual(cameraPoint(.5, .5, 0, 0, 0, 0), { x: .5, y: .5 });
});
