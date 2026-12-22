import assert from 'node:assert/strict';
import test from 'node:test';
import { createRoomMicrophone } from '../src/web/features/rooms/roomMicrophone.js';
import type { MicrophoneState } from '../src/core/microphoneState.js';

function trackDouble() {
  const track = Object.assign(new EventTarget(), {
    readyState: 'live',
    stop() { this.readyState = 'ended'; }
  });
  const stream = { getTracks: () => [track], getAudioTracks: () => [track] } as unknown as MediaStream;
  return { track, stream };
}
function fixture(acquire: () => Promise<MediaStream>) {
  const states: MicrophoneState[] = [];
  const mic = createRoomMicrophone(state => states.push(state), {
    startAudio: async () => {}, acquire,
    connect: () => ({ unmute() {}, volume() {}, dispose() {} })
  });
  return { mic, states };
}

test('room close, leave and piece switch release the track', async () => {
  for (const reason of ['close overlay', 'leave room', 'switch piece']) {
    const { track, stream } = trackDouble();
    const { mic, states } = fixture(async () => stream);
    await mic.press([], 1);
    assert.deepEqual(states, ['starting', 'live'], reason);
    mic.stop();
    assert.equal(track.readyState, 'ended', reason);
    assert.equal(states.at(-1), 'idle');
  }
});

test('track loss, refusal and cancellation release resources', async () => {
  const { track, stream } = trackDouble();
  const { mic, states } = fixture(async () => stream);
  await mic.press([], 1);
  track.dispatchEvent(new Event('ended'));
  assert.equal(states.at(-1), 'lost');
  assert.equal(track.readyState, 'ended');
  for (const [name, state] of [['NotAllowedError', 'denied'], ['NotFoundError', 'no-device'], ['AbortError', 'dismissed']] as const) {
    const attempt = fixture(async () => { throw new DOMException('test', name); });
    await attempt.mic.press([], 1);
    assert.equal(attempt.states.at(-1), state);
  }
  let resolve!: (stream: MediaStream) => void;
  const late = trackDouble();
  const pending = fixture(() => new Promise(r => { resolve = r; }));
  const starting = pending.mic.press([], 1);
  await Promise.resolve();
  pending.mic.stop();
  resolve(late.stream);
  await starting;
  assert.equal(late.track.readyState, 'ended');
  assert.equal(pending.states.at(-1), 'idle');
});

test('microphone mute and volume control the independent graph', async () => {
  const { track, stream } = trackDouble();
  const calls: Array<boolean | number | string[]> = [];
  const mic = createRoomMicrophone(() => {}, {
    startAudio: async () => {}, acquire: async () => stream,
    connect: (_stream, effects, volume) => {
      calls.push(effects, volume);
      return { unmute: on => calls.push(on), volume: value => calls.push(value), dispose() {} };
    }
  });
  await mic.press(['chorus'], .7);
  mic.unmute(true); mic.volume(.4); mic.unmute(false); mic.stop();
  assert.deepEqual(calls, [['chorus'], .7, true, .4, false]);
  assert.equal(track.readyState, 'ended');
});
