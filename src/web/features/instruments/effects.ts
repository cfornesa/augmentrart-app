import * as Tone from 'tone';

// Each voice enters the same ordered chain. Nodes are created only after a sound gesture.
export function createEffects(effects: string[], volume: number, destination = true) {
  const master = new Tone.Gain(volume);
  const nodes: Array<{ dispose(): unknown }> = [master];
  let previous: Tone.ToneAudioNode | undefined;
  let input: Tone.ToneAudioNode | undefined;
  for (const effect of effects) {
    let node: Tone.ToneAudioNode;
    let output: Tone.ToneAudioNode;
    if (effect === 'distortion') {
      node = output = new Tone.Distortion(0.4); nodes.push(node);
    } else if (effect === 'chorus') {
      node = output = new Tone.Chorus(1.5, 3.5, 0.7).start(); nodes.push(node);
    } else if (effect === 'tremolo') {
      node = output = new Tone.Tremolo(9, 0.7).start(); nodes.push(node);
    } else if (effect === 'pitchshift') {
      node = output = new Tone.PitchShift(7); nodes.push(node);
    } else if (effect === 'bitcrusher') {
      node = output = new Tone.BitCrusher(4);
      nodes.push(node);
    } else if (effect === 'flanger') {
      const delay = new Tone.Delay(0.004, 0.03);
      const lfo = new Tone.LFO(0.3, 0.001, 0.009).start();
      const mix = new Tone.Gain(0.5);
      const entry = new Tone.Gain(1);
      entry.connect(mix); entry.connect(delay); delay.connect(mix); lfo.connect(delay.delayTime);
      nodes.push(delay, lfo, mix, entry); node = entry; output = mix;
    } else if (effect === 'ringmodulator') {
      const gain = new Tone.Gain(0);
      const oscillator = new Tone.Oscillator(35, 'sine').start();
      oscillator.connect(gain.gain); nodes.push(gain, oscillator); node = output = gain;
    } else continue;
    if (!input) input = node;
    previous?.connect(node);
    previous = output;
  }
  if (!input) input = master;
  else previous?.connect(master);
  if (destination) master.toDestination();
  return { input, master, dispose() { nodes.forEach(node => node.dispose()); } };
}
