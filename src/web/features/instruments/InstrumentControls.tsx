import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { HandStatusPill, type HandStatus } from '../../components/scheme/Toast.js';
declare const __DOWNLOAD_BUILD__: boolean;
import { SCALES, VOICES, MIC_EFFECTS, VISITOR_VOICES, namedVoicePreset, stepNote, movementSound, scaleMidi } from '../../../core/sonicPresets.js';
import { instrumentRange, isBlackKey, rangeMidi, rangeSettings, DEFAULT_RANGE, START_OCTAVES, OCTAVE_COUNTS } from '../../../core/instrumentRange.js';
import { rangeOverride } from './rangeOverride.js';
import { voiceOverride } from './voiceOverride.js';
import * as Tone from 'tone';
import { createEffects } from './effects.js';
import { createMicrophone } from './microphone.js';
import { announceViewDriver } from '../../components/useGyroscope.js';
import { sharedTracking } from '../../sharedTracking.js';

import type { InstrumentBinding, InstrumentSignal } from '../../../core/instrumentSignals.js';

export function defaultCameraOpacity(placement: 'overlay' | 'background'): number {
  return placement === 'overlay' ? 35 : 100;
}

export function applyCameraOpacity(video: { style: { opacity: string } } | null, percent: number) {
  if (video) video.style.opacity = String(Math.max(0, Math.min(100, percent)) / 100);
}

export function bindCameraOpacity(input: EventTarget & { value: string }, update: (percent: number) => void) {
  input.addEventListener('input', () => update(Number(input.value)));
}

// Map the mirrored source through the centered object-fit: cover crop.
export function cameraPoint(x: number, y: number, sourceWidth: number, sourceHeight: number, width: number, height: number) {
  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const clamp = (n: number) => Math.max(0, Math.min(1, n));
  if (![sourceWidth, sourceHeight, width, height].every(n => Number.isFinite(n) && n > 0)) return { x: clamp(1 - x), y: clamp(y) };
  return {
    x: clamp(.5 + (.5 - x) / (width / (sourceWidth * scale))),
    y: clamp(.5 + (y - .5) / (height / (sourceHeight * scale))),
  };
}

export type Assets = { wasm: string; model: string; loader?: string; binary?: string };
export function mountInstrument(host: HTMLElement, viewer: HTMLElement, binding: InstrumentBinding & { controls?: import('../../../core/exhibitControls.js').ExhibitControls }, assets: Assets, portable = false): () => void {
  const pillHost = document.createElement('div');
  pillHost.className = 'instrument-hand-status';
  viewer.append(pillHost);
  const pill = createRoot(pillHost);
  let handStatus: HandStatus = 'off', gesture: string | null = null;
  let lastSeen = -Infinity, frameGesture: string | null = null;
  const showPill = () => pill.render(createElement(HandStatusPill, { status: handStatus, gesture }));
  function updateActivity() {
    if (performance.now() - lastSeen >= 250) frameGesture = null;
    const next = performance.now() - lastSeen < 250 ? frameGesture ?? 'ready' : null;
    if (next !== gesture) { gesture = next; showPill(); }
  }
  const activityTimer = window.setInterval(updateActivity, 100);
  function gestureMessage(event: MessageEvent) {
    const frames = viewer.querySelectorAll('iframe');
    if (event.source !== frames[frames.length - 1]?.contentWindow || event.data?.type !== 'augmentrart:gesture') return;
    frameGesture = ['Look', 'Move', 'Orbit', 'Zoom'].includes(event.data.gesture) ? event.data.gesture : null;
    updateActivity();
  }
  window.addEventListener('message', gestureMessage);
  let disposed = false, enabled = true, volume = 0.7, mode: 'piano' | 'theremin' = 'piano';
  const overrides = binding.slug ? voiceOverride(localStorage, binding.slug) : null;
  let voiceName = overrides?.read() ?? binding.instrument;
  let activeVoice = '';
  const rangeStore = binding.slug ? rangeOverride(sessionStorage, binding.slug) : null;
  const pieceRange = binding.range ?? DEFAULT_RANGE;
  let selection = rangeStore?.read() ?? pieceRange;
  let range = instrumentRange(selection.startOctave, selection.count);
  const scale = SCALES[binding.scale ?? 'chromatic'] ?? SCALES.chromatic!;
  let timer: number | undefined, stepIndex = 0;
  let movementActive = false;
  const microphone = createMicrophone();
  const cameraStream = sharedTracking.camera;
  let cameraHeld = false, micActive = false, micPending = false, micGeneration = 0;
  let chain: ReturnType<typeof createEffects> | null = null;
  let micChain: ReturnType<typeof createEffects> | null = null;
  let micObserver: MutationObserver | undefined;
  let stream: MediaStream | null = null, video: HTMLVideoElement | null = null;
  let connection: MutationObserver | undefined;
  let restore: (() => void) | undefined;
  let unsubscribe: (() => void) | undefined, generation = 0, lastMidi = -1;
  let piano: Tone.PolySynth | null = null, theremin: Tone.Synth | null = null, movementFilter: Tone.Filter | null = null;
  const controls: HTMLElement[] = [];
  const status = document.createElement('span'); status.setAttribute('role', 'status');
  let cameraOpacity = defaultCameraOpacity(binding.placement);
  const opacityLabel = document.createElement('label'); opacityLabel.textContent = 'Camera opacity '; opacityLabel.hidden = true;
  const opacity = document.createElement('input'); opacity.type = 'range'; opacity.min = '0'; opacity.max = '100'; opacity.step = '1';
  opacity.value = String(cameraOpacity);
  bindCameraOpacity(opacity, value => { cameraOpacity = value; applyCameraOpacity(video, cameraOpacity); });
  opacityLabel.append(opacity);
  function button(label: string, action: () => void) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'button--secondary'; b.textContent = label;
    b.onclick = action; host.append(b); controls.push(b); return b;
  }
  function send(signal: InstrumentSignal) {
    viewer.querySelectorAll('iframe').forEach(frame => frame.contentWindow?.postMessage(signal, '*'));
  }
  function audio(category: 'Ambient' | 'Movement' | 'Melodic' = 'Melodic') {
    if (disposed || !enabled) return false;
    void Tone.start().catch(() => { status.textContent = 'Sound could not start.'; });
    if (!chain) chain = createEffects(binding.effects ?? [], enabled ? volume : 0);
    const index = VISITOR_VOICES.indexOf(category);
    const chosen = visitorStores[index]?.read();
    const nextVoice = chosen ?? binding.instrument;
    const identity = category + ':' + nextVoice;
    if (piano && activeVoice !== identity) {
      piano.dispose(); theremin?.dispose(); movementFilter?.dispose();
      piano = null; theremin = null; movementFilter = null;
    }
    if (!piano) {
      activeVoice = identity; voiceName = nextVoice;
      const families = { synth: Tone.Synth, amsynth: Tone.AMSynth, fmsynth: Tone.FMSynth, membranesynth: Tone.MembraneSynth,
        metalsynth: Tone.MetalSynth, plucksynth: Tone.Synth, duosynth: Tone.DuoSynth };
      const named = binding.soundInstrument && !chosen;
      const voice = named ? Tone.Synth : families[voiceName as keyof typeof families] ?? Tone.Synth;
      piano = new Tone.PolySynth(voice as typeof Tone.Synth, ...(named ? [namedVoicePreset(binding.soundInstrument!)] as const : [])).connect(chain.input);
      movementFilter = new Tone.Filter(20000, 'lowpass').connect(chain.input);
      theremin = new (voice as typeof Tone.Synth)(named ? namedVoicePreset(binding.soundInstrument!) : undefined).connect(movementFilter);
      updateVolume();
    }
    return true;
  }
  function updateVolume() {
    if (chain) chain.master.gain.rampTo(enabled ? volume : 0, 0.03);
  }
  function note(midi: number, on: boolean, category: 'Ambient' | 'Movement' | 'Melodic' = 'Melodic') {
    if (on && audio(category)) {
      const frequency = Tone.Frequency(midi, 'midi').toNote();
      if (mode === 'piano') piano?.triggerAttackRelease(frequency, '8n');
      else theremin?.triggerAttack(frequency);
      send({ type: 'augmentrart:note', midi, on: true });
    } else if (!on) {
      theremin?.triggerRelease(); send({ type: 'augmentrart:note', midi, on: false });
    }
  }
  const sound = button('Sound on', () => { enabled = !enabled; updateVolume(); sound.textContent = enabled ? 'Sound on' : 'Sound off'; sound.setAttribute('aria-pressed', String(enabled)); });
  sound.setAttribute('aria-pressed', 'true');
  const slider = document.createElement('input'); slider.type = 'range'; slider.min = '0'; slider.max = '1'; slider.step = '0.01'; slider.value = String(volume);
  slider.setAttribute('aria-label', 'Volume'); slider.oninput = () => { volume = Number(slider.value); updateVolume(); }; host.append(slider); controls.push(slider);
  const keys = document.createElement('div'); keys.hidden = true; keys.className = 'instrument-scroll'; keys.setAttribute('aria-label', 'Instrument keys');
  // Portable downloads do not load the app stylesheet.
  const portableStyle = portable ? document.createElement('style') : null;
  if (portableStyle) {
    portableStyle.textContent = `
      .instrument-scroll{max-width:100%;overflow-x:auto}
      .instrument-keyboard{--white-key-width:44px;--black-key-width:28px;position:relative;display:flex;height:112px}
      .instrument-key{box-sizing:border-box;border:1px solid #333;border-radius:0 0 5px 5px;font-size:12px;display:flex;align-items:flex-end;justify-content:center;padding:0 0 8px;cursor:pointer}
      .instrument-key--white{width:var(--white-key-width);flex:0 0 var(--white-key-width);height:112px;background:white;color:#222}
      .instrument-key--black{position:absolute;top:0;width:var(--black-key-width);height:68px;background:#222;color:white;z-index:1}
      .instrument-range{display:flex;flex-wrap:wrap;gap:.5rem}
      .instrument-range[hidden],.instrument-scroll[hidden],.instrument-axis[hidden]{display:none}
      .instrument-axis,.instrument-range select,.instrument-range button{min-height:44px}
    `;
    host.append(portableStyle);
  }
  const keyboard = document.createElement('div'); keyboard.className = 'instrument-keyboard'; keys.append(keyboard);
  const axis = document.createElement('input'); axis.type = 'range'; axis.className = 'instrument-axis'; axis.setAttribute('aria-label', 'Theremin pitch'); axis.min = '0'; axis.max = '1'; axis.step = '0.001'; axis.value = '0'; axis.hidden = true;
  let axisMidi = -1;
  axis.oninput = () => {
    const midi = scaleMidi(rangeMidi(Number(axis.value), range), scale);
    if (midi !== axisMidi) { if (axisMidi >= 0) note(axisMidi, false); note(midi, true); axisMidi = midi; }
  };
  const releaseAxis = () => { if (axisMidi >= 0) note(axisMidi, false); axisMidi = -1; };
  axis.onpointerup = axis.onpointercancel = axis.onblur = releaseAxis;
  const pianoButton = button('Piano', () => { mode = 'piano'; releaseAxis(); keys.hidden = false; axis.hidden = true; audio(); });
  const thereminButton = button('Theremin', () => { mode = 'theremin'; keys.hidden = true; axis.hidden = false; audio(); });
  const letters = 'asdfghjkl;';
  let notes: number[] = [];
  function drawKeys() {
    keyboard.replaceChildren();
    notes = range.notes.filter(midi => scale.includes(midi % 12));
    let whites = 0;
    for (const midi of range.notes) {
      const key = document.createElement('button'); key.type = 'button';
      const black = isBlackKey(midi);
      key.className = black ? 'instrument-key instrument-key--black' : 'instrument-key instrument-key--white';
      key.textContent = Tone.Frequency(midi, 'midi').toNote().replace(/-?\d+$/, '');
      key.setAttribute('aria-label', Tone.Frequency(midi, 'midi').toNote());
      if (black) key.style.left = `calc(${whites} * var(--white-key-width) - var(--black-key-width) / 2)`;
      else whites++;
      const playMidi = scaleMidi(midi, scale);
      key.onpointerdown = e => { key.setPointerCapture(e.pointerId); note(playMidi, true); };
      key.onpointerup = key.onpointercancel = () => note(playMidi, false);
      key.onclick = e => { if (e.detail === 0) { note(playMidi, true); note(playMidi, false); } };
      keyboard.append(key);
    }
    keyboard.style.width = `calc(${whites} * var(--white-key-width))`;
  }
  drawKeys();
  const rangeControls = document.createElement('div'); rangeControls.className = 'instrument-range';
  function rangeSelect(label: string, values: number[]) {
    const wrapper = document.createElement('label'); wrapper.textContent = label + ' ';
    const select = document.createElement('select'); select.setAttribute('aria-label', label);
    for (const value of values) { const option = document.createElement('option'); option.value = String(value); option.textContent = String(value); select.append(option); }
    wrapper.append(select); rangeControls.append(wrapper); return select;
  }
  const startSelect = rangeSelect('Starting octave', START_OCTAVES);
  const countSelect = rangeSelect('Octave count', OCTAVE_COUNTS);
  function syncRange() {
    startSelect.value = String(selection.startOctave); countSelect.value = String(selection.count);
    for (const option of countSelect.options) option.disabled = Number(option.value) > 9 - selection.startOctave;
    range = instrumentRange(selection.startOctave, selection.count); drawKeys();
  }
  startSelect.onchange = countSelect.onchange = () => {
    selection = rangeSettings(Number(startSelect.value), Number(countSelect.value));
    rangeStore?.write(selection.startOctave, selection.count); syncRange();
  };
  const clearRange = document.createElement('button'); clearRange.type = 'button'; clearRange.className = 'button--secondary'; clearRange.textContent = 'Clear range';
  clearRange.onclick = () => { rangeStore?.clear(); selection = pieceRange; syncRange(); };
  rangeControls.append(clearRange); syncRange();
  if ((binding.instrument === 'none' && !binding.soundInstrument) || (binding.controls && !binding.controls.sound)) rangeControls.hidden = true;
  const voiceSelectors: HTMLSelectElement[] = [];
  const visitorStores = binding.slug ? VISITOR_VOICES.map((name, i) =>
    voiceOverride(localStorage, binding.slug! + (i === 2 ? '' : ':' + name.toLowerCase()))) : [];
  if (visitorStores.length && (binding.instrument !== 'none' || binding.soundInstrument)) {
    for (const [index, name] of VISITOR_VOICES.entries()) {
      const store = visitorStores[index]!;
      const label = document.createElement('label'); label.textContent = name + ' ';
      const select = document.createElement('select'); select.setAttribute('aria-label', name);
      const original = document.createElement('option'); original.value = ''; original.textContent = 'Piece voice'; select.append(original);
      for (const v of VOICES) { const option = document.createElement('option'); option.value = v; option.textContent = v; select.append(option); }
      select.value = store.read() ?? '';
      select.onchange = () => {
        if (select.value) store.write(select.value); else store.clear();
        const hadAudio = Boolean(piano); stopAudio();
        voiceName = store.read() ?? binding.instrument;
        if (hadAudio) audio();
      };
      label.append(select); host.append(label); voiceSelectors.push(select);
    }
  }
  let automatic: HTMLButtonElement | undefined;
  function stopSteps() {
    if (timer !== undefined) window.clearInterval(timer);
    timer = undefined;
    if (automatic) automatic.textContent = 'Start sequence';
  }
  if (binding.mode === 'ambient' || binding.mode === 'step') {
    automatic = button('Start sequence', () => {
      if (timer !== undefined) { stopSteps(); return; }
      if (!audio()) return;
      mode = 'piano';
      const tick = () => {
        const midi = stepNote(scale, range.lowMidi, stepIndex, Math.random);
        stepIndex = scale.indexOf(midi - range.lowMidi);
        note(midi, true, 'Ambient');
      };
      tick(); timer = window.setInterval(tick, binding.mode === 'ambient' ? 800 : 250);
      if (automatic) automatic.textContent = 'Stop sequence';
    });
  }
  const pressed = new Map<string, number>();
  function keydown(e: KeyboardEvent) {
    const k = e.key.toLowerCase(), i = letters.indexOf(k);
    const midi = k === 'w' ? scaleMidi(range.lowMidi + 1, scale) : notes[i];
    if (keys.hidden || midi === undefined || e.repeat || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName ?? '')) return;
    pressed.set(k, midi); note(midi, true);
  }
  function keyup(e: KeyboardEvent) {
    const k = e.key.toLowerCase(), midi = pressed.get(k);
    if (midi !== undefined) { pressed.delete(k); note(midi, false); }
  }
  window.addEventListener('keydown', keydown); window.addEventListener('keyup', keyup);
  let handButton: HTMLButtonElement | undefined;
  let handRequested = false;
  function stopCamera() {
    movementActive = false; generation++;
    handStatus = 'off'; gesture = frameGesture = null; lastSeen = -Infinity; showPill();
    handRequested = false; if (handButton) handButton.textContent = 'Start hand navigation';
    connection?.disconnect(); connection = undefined;
    if (cameraHeld) {
      cameraStream.release('view');
      if (binding.hand) cameraStream.release('tracking');
      cameraHeld = false;
    }
    stream = null;
    unsubscribe?.(); unsubscribe = undefined;
    restore?.(); restore = undefined;
    if (video) { video.srcObject = null; video.remove(); video = null; }
    opacityLabel.hidden = true;
    if (lastMidi >= 0) { note(lastMidi, false); lastMidi = -1; }
    send({ type: 'augmentrart:hand', x: 0, y: 0, present: false });
    camera.textContent = 'Start camera';
  }
  function stopHandForGyroscope(event: Event) {
    if ((event as CustomEvent<{ driver: string }>).detail.driver !== 'gyroscope' || !handRequested) return;
    handRequested = false;
    if (handButton) handButton.textContent = 'Start hand navigation';
    stopCamera();
    if (binding.controls?.camera) void startCamera();
  }
  window.addEventListener('augmentrart:view-driver', stopHandForGyroscope);
  const camera = button('Start camera', () => {
    if (stream) stopCamera();
    else { handRequested = false; if (!binding.controls && binding.mode && binding.hand) audio(); void startCamera(); }
  });
  async function startCamera() {
    const current = ++generation;
    camera.disabled = true; status.textContent = '';
    try {
      cameraHeld = true;
      const requests = [cameraStream.acquire('view')];
      if (binding.hand && (!binding.controls || handRequested)) requests.push(cameraStream.acquire('tracking'));
      const [acquired] = await Promise.all(requests);
      if (!acquired) throw new Error('Camera unavailable');
      if (disposed || current !== generation) return;
      stream = acquired;
      video = document.createElement('video'); video.muted = true; video.playsInline = true; video.srcObject = stream;
      const frames = viewer.querySelectorAll('iframe'); const wrap = frames[frames.length - 1]?.parentElement;
      if (!wrap) throw new Error('No piece frame');
      video.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;transform:scaleX(-1);z-index:' + (binding.placement === 'overlay' ? '3' : '0');
      applyCameraOpacity(video, (portable && !binding.camera) || (binding.controls && !binding.controls.camera) ? 0 : cameraOpacity);
      if (binding.placement === 'background') {
        const frame = frames[frames.length - 1]!;
        const oldWrap = wrap.style.background, oldFrame = frame.style.background, oldPosition = frame.style.position, oldZ = frame.style.zIndex;
        wrap.style.background = 'transparent'; frame.style.background = 'transparent'; frame.style.position = 'relative'; frame.style.zIndex = '1';
        restore = () => { wrap.style.background = oldWrap; frame.style.background = oldFrame; frame.style.position = oldPosition; frame.style.zIndex = oldZ; };
      }
      wrap.prepend(video);
      connection = new MutationObserver(() => {
        const activeFrames = viewer.querySelectorAll('iframe');
        if (video && (!video.isConnected || activeFrames[activeFrames.length - 1]?.parentElement !== video.parentElement)) stopCamera();
      });
      connection.observe(document, { childList: true, subtree: true });
      await video.play();
      if (current !== generation || disposed) return;
      camera.textContent = 'Stop camera';
      if (binding.mode && binding.hand && (!binding.controls || handRequested) && (!binding.controls || binding.controls.sound) && audio('Movement')) movementActive = true;
      opacityLabel.hidden = (portable && !binding.camera) || Boolean(binding.controls && !binding.controls.camera);
      if (binding.hand && (!binding.controls || handRequested)) {
        handStatus = 'preparing'; showPill();
        const release = await sharedTracking.subscribe(acquired, assets, ({ points: landmarks, palmScale, pinch, pinchRatio, pointing }) => {
            if (!video || disposed || current !== generation) return;
            const point = landmarks?.[8];
            const wrist = landmarks?.[0];
            const pose = wrist ? cameraPoint(wrist.x, wrist.y, video.videoWidth, video.videoHeight, video.clientWidth, video.clientHeight) : { x: 0, y: 0 };
            const { x, y } = point ? cameraPoint(point.x, point.y, video.videoWidth, video.videoHeight, video.clientWidth, video.clientHeight) : { x: 0, y: 0 };
            lastSeen = point ? performance.now() : -Infinity;
            if (!point) frameGesture = null;
            updateActivity();
            const handMessage = { type: 'augmentrart:hand' as const, x, y, present: Boolean(point), palmScale, pinch, pinchRatio, pointing, pose: pinch ? 'pinch' as const : 'open' as const, wrist: pose };
            send(handMessage);
            if (binding.mode && point && enabled && movementActive && audio('Movement')) {
              const sound = movementSound(x, y, palmScale, true, binding.mode);
              movementFilter?.frequency.rampTo(200 + sound.brightness * 10000, .06);
              if (theremin) {
                theremin.frequency.rampTo(Tone.Frequency(scaleMidi(rangeMidi(binding.mode === 'step' ? y : x, range), scale), 'midi').toFrequency(), .06);
                if (lastMidi < 0) theremin.triggerAttack(Tone.Frequency(scaleMidi(rangeMidi(binding.mode === 'step' ? y : x, range), scale), 'midi').toNote());
                lastMidi = sound.midi;
              }
            } else if (point && mode === 'theremin' && enabled) {
              const midi = scaleMidi(rangeMidi(x, range), scale);
              if (midi !== lastMidi) { if (lastMidi >= 0) note(lastMidi, false); note(midi, true); lastMidi = midi; }
            } else if (lastMidi >= 0) { note(lastMidi, false); lastMidi = -1; }
        });
        if (disposed || current !== generation) release(); else { unsubscribe = release; handStatus = 'ready'; showPill(); }
      }
    } catch { if (current === generation) { stopCamera(); status.textContent = 'Camera unavailable. Touch and keys still work.'; } }
    finally { camera.disabled = false; }
  }
  if (portable && !binding.camera && !binding.hand) { camera.hidden = true; opacityLabel.hidden = true; }
  if (portable && binding.instrument === 'none') {
    sound.hidden = slider.hidden = pianoButton.hidden = thereminButton.hidden = true;
  }
  let micButton: HTMLButtonElement | undefined, unmuteButton: HTMLButtonElement | undefined;
  function stopMic() {
    micGeneration++; micPending = false; micActive = false; microphone.stop(); micChain?.dispose(); micChain = null;
    micObserver?.disconnect(); micObserver = undefined;
    if (!(typeof __DOWNLOAD_BUILD__ !== 'undefined' && __DOWNLOAD_BUILD__)) {
      if (micButton) { micButton.textContent = 'Start microphone'; micButton.disabled = false; }
      if (unmuteButton) { unmuteButton.hidden = true; unmuteButton.textContent = 'Unmute microphone'; }
    }
  }
  let micEffect = "";
  let micSelect: HTMLSelectElement | undefined;
  if (binding.mic && !portable && !(typeof __DOWNLOAD_BUILD__ !== 'undefined' && __DOWNLOAD_BUILD__)) {
    micButton = button('Start microphone', () => {
      if (micActive || micPending) { stopMic(); return; }
      void Tone.start().catch(() => { status.textContent = 'Sound could not start.'; });
      const current = ++micGeneration;
      micPending = true; status.textContent = '';
      if (micButton) micButton.textContent = 'Cancel microphone';
      const frames = viewer.querySelectorAll('iframe');
      const frame = frames[frames.length - 1];
      micObserver = new MutationObserver(() => { if (!frame?.isConnected) stopMic(); });
      micObserver.observe(document, { childList: true, subtree: true });
      micChain = createEffects([...new Set([...(binding.effects ?? []), ...(micEffect ? [micEffect] : [])])], micMuted ? 0 : volume);
      void microphone.start(micChain.input).then(started => {
        if (!started || current !== micGeneration || disposed) return;
        micPending = false; micActive = true;
        if (micButton) micButton.textContent = 'Stop microphone';
        if (unmuteButton) unmuteButton.hidden = false;
        status.textContent = 'Microphone is muted to prevent feedback. Use headphones before unmuting.';
      }).catch(() => {
        if (current === micGeneration) { stopMic(); status.textContent = 'Microphone unavailable. Other sound controls still work.'; }
      });
    });
    unmuteButton = button('Unmute microphone', () => {
      const unmute = unmuteButton?.textContent === 'Unmute microphone';
      microphone.unmute(unmute);
      if (micChain) micChain.master.gain.value = unmute && !micMuted ? volume : 0;
      if (unmuteButton) unmuteButton.textContent = unmute ? 'Mute microphone' : 'Unmute microphone';
    });
    unmuteButton.hidden = true;
    const label = document.createElement('label'); label.textContent = 'Microphone effect ';
    micSelect = document.createElement('select');
    for (const item of [{ key: '', name: 'None' }, ...MIC_EFFECTS]) {
      const option = document.createElement('option'); option.value = item.key; option.textContent = item.name; micSelect.append(option);
    }
    micSelect.onchange = () => { stopMic(); micEffect = micSelect!.value; };
    label.append(micSelect); host.append(label);
  }
  function stopAudio() {
    stopSteps();
    if (piano || theremin || chain) {
      piano?.dispose(); theremin?.dispose(); movementFilter?.dispose(); movementFilter = null; piano = null; theremin = null; chain?.dispose(); chain = null;
      if (!micActive && !micPending) void (Tone.getContext().rawContext as AudioContext).suspend().catch(() => {});
    }
  }
  let micMuted = false;
  function roomSound(event: Event) {
    const state = (event as CustomEvent<import('../../components/roomSound.js').RoomSoundState>).detail;
    enabled = !state.muted && state.engineOn; volume = state.volume; micMuted = state.muted; updateVolume();
    if (micChain) micChain.master.gain.value = micMuted ? 0 : volume;
    if (!state.engineOn) { releaseAxis(); stopAudio(); }
  }
  if (binding.controls) host.addEventListener('exhibit-sound', roomSound);
  if (binding.controls) {
    const c = binding.controls;
    camera.hidden = !c.camera;
    handButton = button('Start hand navigation', () => {
      const next = !handRequested;
      if (stream) stopCamera();
      handRequested = next;
      if (next) announceViewDriver('hand');
      if (handButton) handButton.textContent = next ? 'Stop hand navigation' : 'Start hand navigation';
      if (next || c.camera) void startCamera();
    });
    handButton.hidden = !c.hand;
    if (!c.camera) opacityLabel.hidden = true;
    keys.hidden = !c.piano;
    pianoButton.hidden = !c.piano;
    thereminButton.hidden = !c.theremin;
    sound.hidden = slider.hidden = true;
    if (!c.sound && automatic) automatic.hidden = true;
  }
  const stop = button('Stop', () => { stopCamera(); stopMic(); keys.hidden = true; axis.hidden = true; releaseAxis(); stopAudio(); });
  host.append(opacityLabel, rangeControls, keys, axis, status);
  const sections: Record<string, Node[]> = {
    sound: [sound, slider, ...voiceSelectors.map(select => select.parentElement!)],
    piano: [pianoButton, thereminButton, keys, axis, rangeControls, ...(automatic ? [automatic] : []), stop],
    camera: [camera, opacityLabel, ...(handButton ? [handButton] : [])],
    microphone: [...(micButton ? [micButton] : []), ...(unmuteButton ? [unmuteButton] : []), ...(micSelect?.parentElement ? [micSelect.parentElement] : [])]
  };
  for (const [name, nodes] of Object.entries(sections)) {
    if (name === 'camera' && binding.controls && !binding.controls.camera && !binding.controls.hand) continue;
    if (name === 'piano' && binding.instrument === 'none' && !binding.soundInstrument) continue;
    if (name === 'microphone' && !micButton) continue;
    const section = document.createElement('div'); section.dataset.instrumentSection = name;
    section.append(...nodes); host.append(section);
  }
  function leave() { stopCamera(); stopMic(); stopAudio(); }
  window.addEventListener('pagehide', leave);
  return () => {
    window.removeEventListener('augmentrart:view-driver', stopHandForGyroscope);
    host.removeEventListener('exhibit-sound', roomSound);
    disposed = true; leave(); window.removeEventListener('pagehide', leave);
    window.clearInterval(activityTimer); window.removeEventListener('message', gestureMessage); pill.unmount(); pillHost.remove();
    window.removeEventListener('keydown', keydown); window.removeEventListener('keyup', keyup);
    host.querySelectorAll('[data-instrument-section]').forEach(c => c.remove());
    controls.forEach(c => c.remove()); portableStyle?.remove(); opacityLabel.remove(); keys.remove(); axis.remove(); rangeControls.remove(); status.remove();
  };
}
