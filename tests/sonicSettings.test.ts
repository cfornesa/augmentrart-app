import test from 'node:test';
import assert from 'node:assert/strict';
import { readSetting, writeSetting, isSettingOnlyChange } from '../src/core/pieceRegistry.js';
import { instrumentBinding } from '../src/core/instrumentSignals.js';
import { sharedCamera } from '../src/web/features/instruments/cameraStream.js';
import { editSystemInstructions } from '../src/core/aiInstructions.js';

test('effects and microphone share registry values across settings doors and immersive overrides', () => {
  const base = writeSetting('<main></main>', 'synth', 'instrument');
  const manual = writeSetting(writeSetting(base, 'flanger,bitcrusher', 'effects'), 'on', 'mic');
  const ai = writeSetting(writeSetting(base, 'flanger,bitcrusher', 'effects'), 'on', 'mic');
  assert.equal(manual, ai);
  assert.ok(isSettingOnlyChange(base, ai));
  assert.equal(readSetting(ai, 'effects'), 'flanger,bitcrusher');
  assert.deepEqual(instrumentBinding(ai)?.effects, ['flanger', 'bitcrusher']);
  assert.equal(instrumentBinding(ai)?.mic, true);
  assert.equal(instrumentBinding(writeSetting(ai, 'off', 'immersive-mic'), true)?.mic, undefined);
  assert.equal(readSetting('<div id="augmentrart-settings" data-effects="bad" data-mic="bad"></div>', 'effects'), '');
  assert.equal(readSetting('<div id="augmentrart-settings" data-mic="bad"></div>', 'mic'), 'off');
  assert.match(editSystemInstructions('settings'), /data-effects/);
  assert.match(editSystemInstructions('settings'), /data-mic/);
  assert.equal(instrumentBinding(writeSetting('<main></main>', 'bitcrusher', 'effects')), null);
});

test('camera consumers share one request and stop only at zero', async () => {
  let opens = 0, stops = 0;
  const stream = { getTracks: () => [{ stop: () => { stops++; } }] } as unknown as MediaStream;
  const camera = sharedCamera(async () => { opens++; return stream; });
  const result = await Promise.all(['view', 'theremin', 'hand'].map(name => camera.acquire(name)));
  assert.deepEqual(result, [stream, stream, stream]);
  assert.equal(opens, 1);
  camera.release('view'); camera.release('theremin');
  assert.equal(stops, 0);
  camera.release('hand'); assert.equal(stops, 1);
});

test('camera released during permission prompt stops once permission resolves', async () => {
  let resolve!: (stream: MediaStream) => void;
  let stops = 0;
  const camera = sharedCamera(() => new Promise(r => { resolve = r; }));
  const pending = camera.acquire('view');
  camera.release('view');
  resolve({ getTracks: () => [{ stop: () => { stops++; } }] } as unknown as MediaStream);
  await pending;
  assert.equal(stops, 1);
});

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SettingSwitch } from '../src/web/components/scheme/SettingsPanel.js';
import { PIECE_SETTINGS, explicitSetting } from '../src/core/pieceRegistry.js';
import { MIC_EFFECTS, PIECE_INSTRUMENTS, namedVoicePreset } from '../src/core/sonicPresets.js';

test('sound and mute use switch semantics', () => {
  for (const name of ['Sound engine', 'Mute']) {
    const html = renderToStaticMarkup(createElement(SettingSwitch, { name, checked: true, onChange() {} }));
    assert.match(html, /role="switch"/);
    assert.match(html, /aria-checked="true"/);
    assert.match(html, /aria-hidden="true"/);
    assert.doesNotMatch(html, /type="checkbox"/);
  }
});

test('registry keys and attributes are unique and Sound preserves the legacy instrument', () => {
  assert.equal(new Set(PIECE_SETTINGS.map(x => x.key)).size, PIECE_SETTINGS.length);
  assert.equal(new Set(PIECE_SETTINGS.map(x => x.attribute)).size, PIECE_SETTINGS.length);
  const legacy = writeSetting('<main></main>', 'synth', 'instrument');
  assert.equal(readSetting(legacy, 'sound-instrument'), 'muted');
  assert.equal(explicitSetting(legacy, 'sound-instrument'), undefined);
  assert.equal(instrumentBinding(legacy)?.instrument, 'synth');
  const selected = writeSetting(legacy, 'violin', 'sound-instrument');
  assert.equal(instrumentBinding(selected)?.instrument, 'synth');
  assert.equal(instrumentBinding(selected)?.soundInstrument, 'Violin');
  assert.ok(isSettingOnlyChange(legacy, selected));
  assert.equal(new Set(PIECE_INSTRUMENTS).size, PIECE_INSTRUMENTS.length);
  assert.notDeepEqual(namedVoicePreset('Violin'), namedVoicePreset('Flute'));
});

test('microphone has seven distinct visitor effects', () => {
  assert.deepEqual(MIC_EFFECTS.map(x => x.name), ['Distortion', 'Chorus', 'Tremolo', 'Pitch shift', 'Bitcrusher', 'Flanger', 'Ring mod']);
  assert.equal(new Set(MIC_EFFECTS.map(x => x.key)).size, 7);
});
