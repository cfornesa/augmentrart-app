export type RoomSoundState = { muted: boolean; volume: number; engineOn: boolean };
export const initialRoomSound = (): RoomSoundState => ({ muted: false, volume: .7, engineOn: false });

// A single room audio context serves whichever bound piece is currently selected.
export function createRoomSound() {
  let context: AudioContext | undefined;
  let voice: OscillatorNode | undefined;
  let gain: GainNode | undefined;
  function stop() {
    if (voice) { try { voice.stop(); } catch { /* already stopped */ } voice.disconnect(); voice = undefined; }
    gain?.disconnect(); gain = undefined;
  }
  return {
    note(midi: number, on: boolean, state: RoomSoundState) {
      stop();
      if (!on || state.muted || !state.engineOn || midi < 0 || midi > 127) return;
      context ??= new AudioContext();
      void context.resume().catch(() => {});
      gain = context.createGain(); gain.gain.value = state.volume * .15; gain.connect(context.destination);
      voice = context.createOscillator(); voice.type = 'sine'; voice.frequency.value = 440 * 2 ** ((midi - 69) / 12);
      voice.connect(gain); voice.start();
    },
    stop,
    dispose() { stop(); if (context) void context.close().catch(() => {}); context = undefined; },
  };
}

// The room file uses the same sound state as the focused piece.
export function roomAtmospherePlayback(state: RoomSoundState) {
  return { playing: state.engineOn && !state.muted, volume: Math.max(0, Math.min(1, state.volume)) };
}
