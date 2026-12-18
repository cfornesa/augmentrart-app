import * as Tone from 'tone';

export function createMicrophone() {
  let generation = 0;
  let stream: MediaStream | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let gain: Tone.Gain | null = null;
  let limiter: Tone.Limiter | null = null;
  function stop() {
    generation++;
    source?.disconnect(); source = null;
    gain?.dispose(); gain = null;
    limiter?.dispose(); limiter = null;
    stream?.getTracks().forEach(track => track.stop()); stream = null;
  }
  return {
    async start(output: Tone.ToneAudioNode) {
      stop();
      const current = generation;
      const acquired = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (current !== generation) { acquired.getTracks().forEach(track => track.stop()); return false; }
      stream = acquired;
      try {
        const context = Tone.getContext().rawContext as AudioContext;
        source = context.createMediaStreamSource(stream);
        gain = new Tone.Gain(0);
        limiter = new Tone.Limiter(-12);
        Tone.connect(source, gain);
        gain.connect(limiter); limiter.connect(output);
        return true;
      } catch (error) { stop(); throw error; }
    },
    unmute(on: boolean) { if (gain) gain.gain.rampTo(on ? 0.25 : 0, 0.03); },
    stop,
  };
}
