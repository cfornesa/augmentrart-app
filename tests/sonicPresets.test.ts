import test from 'node:test';
import assert from 'node:assert/strict';
import { SCALES, GENRES, resolveSonic, stepNote, movementSound } from '../src/core/sonicPresets.js';
import { instrumentBinding } from '../src/core/instrumentSignals.js';
import { voiceOverride } from '../src/web/features/instruments/voiceOverride.js';

test('scale tables and genre precedence', () => {
  for (const scale of Object.values(SCALES)) {
    assert.equal(scale[0], 0);
    assert.ok(scale.every((n, i) => n >= 0 && n < 12 && (i === 0 || n > scale[i - 1]!)));
  }
  for (const genre of Object.values(GENRES)) assert.ok(SCALES[genre.scale]);
  assert.deepEqual(resolveSonic({ genre: 'ambient', voice: 'synth', effects: [] }),
    { voice: 'synth', scale: 'minor', effects: [], mode: 'manual' });
  const html = '<div id="augmentrart-settings" data-genre="ambient" data-scale="major" data-sonic-mode="step"></div>';
  assert.equal(instrumentBinding(html)?.instrument, 'duosynth');
  assert.equal(instrumentBinding(html)?.scale, 'major');
  assert.deepEqual(instrumentBinding(html)?.effects, ['flanger']);
  assert.equal(instrumentBinding(html)?.mode, 'step');
  assert.equal(instrumentBinding('<div id="augmentrart-settings" data-sonic-mode="ambient"></div>'), null);
});
test('stepping is reproducible and movement is bounded and silent on loss', () => {
  const run = () => {
    let seed = 42, state = 0;
    const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    return Array.from({ length: 20 }, () => {
      const n = stepNote(SCALES.major!, 60, state, rng); state = SCALES.major!.indexOf(n - 60); return n;
    });
  };
  assert.deepEqual(run(), run());
  assert.equal(movementSound(9, -1, 2, true).midi, 84);
  assert.equal(movementSound(.4, .5, .2, false).amount, 0);
  assert.equal(movementSound(0, 1, .2, true, 'step').midi, 84);
});
test('voice overrides stay in their own browser store and piece key', () => {
  const map = new Map<string, string>();
  const store = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); }, removeItem: (k: string) => { map.delete(k); } };
  const first = voiceOverride(store, 'one');
  first.write('fmsynth');
  assert.equal(voiceOverride(store, 'one').read(), 'fmsynth');
  assert.equal(voiceOverride(store, 'two').read(), undefined);
  first.write('invalid'); assert.equal(first.read(), 'fmsynth');
  first.clear(); assert.equal(first.read(), undefined);
});
