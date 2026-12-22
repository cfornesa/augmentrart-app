import test from 'node:test';
import assert from 'node:assert/strict';
import { capabilities, handSteps } from '../src/core/pieceCapabilities.js';
import { instrumentBinding } from '../src/core/instrumentSignals.js';
import { readSetting, writeSetting, type SettingKey } from '../src/core/pieceRegistry.js';

const version = (code: string, settings: Partial<Record<SettingKey, string>> = {}) => {
  let htmlCode = '<div id="augmentrart-settings"></div>' + code;
  for (const [key, value] of Object.entries(settings)) htmlCode = writeSetting(htmlCode, value, key as SettingKey);
  return { htmlCode, generatedCode: '' };
};

for (const [mode, code, known] of [
  ['aframe', '<a-scene></a-scene>', true],
  ['three', 'THREE.Scene', true],
  ['three import', "import * as THREE from 'three'", true],
  ['model viewer', '<model-viewer></model-viewer>', true],
  ['p5', 'createCanvas(20,20)', false],
  ['svg', '<svg></svg>', false],
  ['c2 fallback', 'c2', false],
  ['c2_interactive fallback', 'c2_interactive', false],
  ['unknown fallback', '<p>Hello</p>', false],
] as const) {
  for (const voice of ['none', 'synth'] as const)
    for (const hand of ['off', 'on'] as const)
      for (const camera of ['off', 'on'] as const)
        test(`${mode}: voice=${voice}, hand=${hand}, camera=${camera}`, () => {
          const v = version(code, { instrument: voice, 'hand-motion': hand, 'camera-overlay': camera, 'sonic-mode': 'step' });
          const c = capabilities(v);
          assert.equal(c.sound, voice !== 'none');
          assert.equal(c.piano, voice !== 'none');
          assert.equal(c.theremin, known ? hand === 'on' : voice !== 'none');
          assert.equal(c.hand, hand === 'on');
          assert.equal(c.camera, camera === 'on');
          assert.equal(c.cameraPlacement, known ? 'background' : 'overlay');
          assert.equal(c.gyroscope, false);
          if (!known) {
            const b = instrumentBinding(v.htmlCode, true);
            assert.equal(c.controls.camera, Boolean(b?.camera));
            assert.equal(c.controls.hand, Boolean(b?.hand));
          }
        });
}

test('H1 defaults and explicit placement for 3D', () => {
  const c = capabilities(version('<a-scene></a-scene>'));
  assert.equal(c.sound, false);
  assert.equal(c.piano, false);
  assert.equal(c.theremin, false);
  assert.equal(c.camera, true);
  assert.equal(c.hand, true);
  assert.equal(c.cameraPlacement, 'background');
  assert.equal(capabilities(version('THREE.Scene', { 'camera-placement': 'overlay' })).cameraPlacement, 'overlay');
});

test('H1 melodic and tracking voice requirements', () => {
  const v = version('THREE.Scene', { instrument: 'synth', 'hand-motion': 'on' });
  assert.equal(capabilities(v).piano, true);
  assert.equal(capabilities(v).theremin, false);
  assert.equal(capabilities(version('THREE.Scene', { instrument: 'synth', 'hand-motion': 'on', 'sonic-mode': 'step' })).theremin, true);
});

test('exhibit flags hide each control and preserve the others', () => {
  const v = version('THREE.Scene', { instrument: 'synth', 'hand-motion': 'on', 'sonic-mode': 'step' });
  for (const key of ['camera', 'piano', 'theremin', 'hand'] as const) {
    const htmlCode = writeSetting(v.htmlCode, 'hide', `exhibit-${key}`);
    assert.equal(readSetting(htmlCode, `exhibit-${key}`), 'hide');
    assert.equal(capabilities({ ...v, htmlCode }).controls[key], false);
  }
});

test('R8 guide order and regular 2D additions', () => {
  const titles = (code: string, immersive: boolean) => capabilities(version(code), 'interactive', immersive).guideSteps.map(s => s.title);
  assert.deepEqual(handSteps.map(s => s.title), ['Look', 'Move', 'Orbit', 'Zoom', 'Stop safely']);
  assert.deepEqual(titles('<p>Art</p>', false), [...handSteps.map(s => s.title), 'Interaction ownership', 'Return to interact']);
  assert.deepEqual(titles('<p>Art</p>', true), handSteps.map(s => s.title));
  assert.deepEqual(titles('THREE.Scene', false), handSteps.map(s => s.title));
});

test('orbit guide describes the room and 3D piece behavior', () => {
  const orbit = handSteps.find(step => step.title === 'Orbit')!;
  assert.match(orbit.text, /circle the focused piece/);
  assert.match(orbit.text, /3D pieces.*turn/);
});
