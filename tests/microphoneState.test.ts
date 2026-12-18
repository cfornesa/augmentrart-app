import assert from 'node:assert/strict';
import test from 'node:test';
import { microphoneStep, microphoneMessage } from '../src/core/microphoneState.js';

test('microphone transitions and refusal messages', () => {
  assert.equal(microphoneStep('idle', 'press'), 'starting');
  assert.equal(microphoneStep('starting', 'press'), 'idle');
  assert.equal(microphoneStep('starting', 'started'), 'live');
  assert.equal(microphoneStep('live', 'press'), 'idle');
  for (const failure of ['denied', 'no-device', 'dismissed', 'lost'] as const) {
    assert.equal(microphoneStep('starting', failure), failure);
    assert.ok(microphoneMessage[failure]);
    assert.equal(microphoneStep(failure, 'press'), 'idle');
  }
  assert.equal(microphoneStep('live', 'lost'), 'lost');
  for (const state of ['starting', 'live', 'denied', 'no-device', 'lost', 'dismissed'] as const)
    assert.equal(microphoneStep(state, 'stop'), 'idle');
  assert.equal(microphoneStep('idle', 'started'), 'idle');
});
