import * as Tone from 'tone';
import { createElement, useEffect, useMemo, useState } from 'react';
import { MIC_EFFECTS } from '../../../core/sonicPresets.js';
import type { InstrumentBinding } from '../../../core/instrumentSignals.js';
import type { RoomSoundState } from '../../components/roomSound.js';
import { microphoneStep, microphoneMessage, type MicrophoneState, type MicrophoneEvent } from '../../../core/microphoneState.js';

// One instance belongs to the room, including its overlay.
type MicrophoneDependencies = {
  startAudio(): Promise<unknown>;
  acquire(): Promise<MediaStream>;
  connect(stream: MediaStream, effects: string[], volume: number): { unmute(on: boolean): void; volume(value: number): void; dispose(): void };
};

function connectMicrophone(stream: MediaStream, effects: string[], volume: number) {
  let source: MediaStreamAudioSourceNode | undefined;
  let gain: Tone.Gain | undefined, limiter: Tone.Limiter | undefined;
  const nodes: Array<{ dispose(): unknown }> = [];
  function dispose() {
    source?.disconnect(); gain?.dispose(); limiter?.dispose(); nodes.forEach(node => node.dispose());
  }
  try {
    source = (Tone.getContext().rawContext as AudioContext).createMediaStreamSource(stream);
    gain = new Tone.Gain(0); limiter = new Tone.Limiter(-12);
    Tone.connect(source, gain); gain.connect(limiter);
    let output: Tone.ToneAudioNode = limiter;
    for (const effect of effects) {
      let next: Tone.ToneAudioNode | undefined;
      if (effect === 'distortion') {
        const node = new Tone.Distortion(.4); nodes.push(node); next = node;
      } else if (effect === 'chorus') {
        const node = new Tone.Chorus(1.5, 3.5, .7).start(); nodes.push(node); next = node;
      } else if (effect === 'tremolo') {
        const node = new Tone.Tremolo(9, .7).start(); nodes.push(node); next = node;
      } else if (effect === 'pitchshift') {
        const node = new Tone.PitchShift(7); nodes.push(node); next = node;
      } else if (effect === 'bitcrusher') {
        const node = new Tone.BitCrusher(4); nodes.push(node); next = node;
      } else if (effect === 'ringmodulator') {
        const node = new Tone.Gain(0), oscillator = new Tone.Oscillator(35, 'sine').start();
        oscillator.connect(node.gain); nodes.push(node, oscillator); next = node;
      } else if (effect === 'flanger') {
        const delay = new Tone.Delay(.004, .03), lfo = new Tone.LFO(.3, .001, .009).start();
        const mix = new Tone.Gain(.5), entry = new Tone.Gain(1);
        entry.connect(mix); entry.connect(delay); delay.connect(mix); lfo.connect(delay.delayTime);
        nodes.push(delay, lfo, mix, entry); output.connect(entry); output = mix; continue;
      }
      if (next) { output.connect(next); output = next; }
    }
    const master = new Tone.Gain(volume); nodes.push(master); output.connect(master); master.toDestination();
    return {
      unmute(on: boolean) { if (gain) gain.gain.value = on ? .25 : 0; },
      volume(value: number) { master.gain.rampTo(value, .03); },
      dispose
    };
  } catch (error) { dispose(); throw error; }
}

const browserDependencies: MicrophoneDependencies = {
  startAudio: () => Tone.start(),
  acquire: () => {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('No device', 'NotFoundError');
    return navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  },
  connect: connectMicrophone
};

export function createRoomMicrophone(notify: (state: MicrophoneState) => void, dependencies = browserDependencies) {
  let state: MicrophoneState = 'idle', generation = 0;
  let stream: MediaStream | undefined;
  let graph: ReturnType<MicrophoneDependencies['connect']> | undefined;
  function transition(event: MicrophoneEvent) { state = microphoneStep(state, event); notify(state); }
  function release() {
    generation++;
    graph?.dispose(); graph = undefined;
    stream?.getTracks().forEach(track => track.stop()); stream = undefined;
  }
  function stop() { release(); transition('stop'); }
  return {
    stop,
    unmute(on: boolean) { graph?.unmute(on); },
    volume(value: number) { graph?.volume(value); },
    async press(effects: string[], volume: number) {
      const previous = state;
      if (previous === 'starting' || previous === 'live') { stop(); return; }
      if (previous !== 'idle') transition('stop');
      transition('press');
      if (state !== 'starting') return;
      const current = ++generation;
      try {
        await dependencies.startAudio();
        if (current !== generation) return;
        const acquired = await dependencies.acquire();
        if (current !== generation) { acquired.getTracks().forEach(track => track.stop()); return; }
        stream = acquired;
        const track = stream.getAudioTracks()[0];
        if (!track || track.readyState === 'ended') { release(); transition('lost'); return; }
        track.addEventListener('ended', () => {
          if (current === generation) { release(); transition('lost'); }
        }, { once: true });
        graph = dependencies.connect(stream, effects, volume);
        transition('started');
      } catch (error) {
        if (current !== generation) return;
        release();
        const name = error instanceof Error ? error.name : '';
        let permission: PermissionState | undefined;
        if (name === 'NotAllowedError' && typeof navigator !== 'undefined') {
          try { permission = (await navigator.permissions.query({ name: 'microphone' as PermissionName })).state; } catch { /* unsupported */ }
          if (generation !== current + 1) return;
        }
        transition(name === 'NotAllowedError' && permission === 'prompt' ? 'dismissed'
          : name === 'NotAllowedError' || name === 'PermissionDeniedError' ? 'denied'
          : name === 'NotFoundError' || name === 'DevicesNotFoundError' ? 'no-device'
          : name === 'AbortError' ? 'dismissed' : 'lost');
      }
    }
  };
}

// Each surface owns one controller, shared by its scene and overlay.
export function useRoomMicrophone(binding: InstrumentBinding | null, sound: RoomSoundState) {
  const [state, setState] = useState<MicrophoneState>('idle');
  const [unmuted, setUnmuted] = useState(false);
  const owner = useMemo(() => createRoomMicrophone(next => {
    setState(next);
    if (next !== 'live') setUnmuted(false);
  }), []);
  useEffect(() => () => owner.stop(), [owner]);
  useEffect(() => {
    owner.volume(sound.muted ? 0 : sound.volume);
  }, [owner, sound.muted, sound.volume, sound.engineOn]);
  const [effect, setEffect] = useState('');
  const controls = binding?.mic ? createElement('div', { className: 'room-microphone',
    style: { background: '#29263b', color: '#fff', padding: '.5rem', borderRadius: '.5rem', maxWidth: '100%', boxSizing: 'border-box' }
  },
    createElement('button', { onClick: () => {
      if (state === 'starting' || state === 'live') owner.stop();
      else void owner.press([...new Set([...(binding.effects ?? []), ...(effect ? [effect] : [])])], sound.muted ? 0 : sound.volume);
    } }, state === 'starting' ? 'Cancel microphone' : state === 'live' ? 'Stop microphone' : 'Start microphone'),
    createElement('label', null, 'Microphone effect ', createElement('select', { value: effect, disabled: state === 'live' || state === 'starting', onChange: (event: { target: { value: string } }) => setEffect(event.target.value) },
      createElement('option', { value: '' }, 'None'), ...MIC_EFFECTS.map(item => createElement('option', { key: item.key, value: item.key }, item.name)))),
    state === 'live' && createElement('button', { onClick: () => {
      owner.unmute(!unmuted); setUnmuted(!unmuted);
    } }, unmuted ? 'Mute microphone' : 'Unmute microphone'),
    createElement('span', { role: 'status' }, state === 'starting' ? 'Waiting for microphone permission.' : microphoneMessage[state])
  ) : null;
  return { owner, controls };
}
