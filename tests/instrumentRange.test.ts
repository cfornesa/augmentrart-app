import test from 'node:test';
import assert from 'node:assert/strict';
import { instrumentRange, isBlackKey, rangeMidi } from '../src/core/instrumentRange.js';
import { instrumentBinding } from '../src/core/instrumentSignals.js';
import { writeSetting } from '../src/core/pieceRegistry.js';
import { rangeOverride } from '../src/web/features/instruments/rangeOverride.js';

test('range clamps safely and includes both C endpoints', () => {
  const one = instrumentRange(4, 1);
  assert.equal(one.lowMidi, 60);
  assert.equal(one.highMidi, 72);
  assert.equal(one.notes.length, 13);
  assert.equal(instrumentRange(2, 4).notes.length, 49);
  assert.equal(instrumentRange(-90, 90).lowMidi, 12);
  assert.equal(instrumentRange(8, 4).highMidi, 120);
  assert.equal(instrumentRange(99, -2).highMidi, 120);
  assert.deepEqual(one.notes.slice(0, 12).map(isBlackKey), [false,true,false,true,false,false,true,false,true,false,true,false]);
  assert.equal(rangeMidi(0, one), one.lowMidi);
  assert.equal(rangeMidi(1, one), one.highMidi);
});

test('piece settings bind through the registry and visitor changes stay in storage', () => {
  const html = writeSetting(writeSetting(writeSetting('', 'synth', 'instrument'), '2', 'start-octave'), '4', 'octave-count');
  assert.deepEqual(instrumentBinding(html)?.range, { startOctave: 2, count: 4 });
  const values = new Map<string,string>();
  const store = { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => { values.set(k,v); }, removeItem: (k: string) => { values.delete(k); } };
  const override = rangeOverride(store, 'piece');
  override.write(3, 2);
  assert.deepEqual(override.read(), { startOctave: 3, count: 2 });
  assert.deepEqual(instrumentBinding(html)?.range, { startOctave: 2, count: 4 });
  override.clear();
  assert.equal(override.read(), undefined);
});

test('manual and settings AI doors write the same range attributes', async () => {
  const { createAiGenerator } = await import('../src/server/ai/generate.js');
  const generator = createAiGenerator({ stub: '1', apiKey: '', provider: 'mistral' });
  const htmlCode = writeSetting('<main></main>', 'synth', 'instrument');
  for (const [key, value] of [['start-octave', '2'], ['octave-count', '4']] as const) {
    const result = await generator.edit({ htmlCode, cssCode: '', generatedCode: '' }, 'settings', `[stub:control ${key} ${value}]`);
    assert.ok(result.ok);
    const edit = result.value.edits[0]!;
    assert.equal(htmlCode.replace(edit.find, edit.replace), writeSetting(htmlCode, value, key));
  }
});
