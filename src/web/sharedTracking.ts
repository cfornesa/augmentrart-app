import { sharedCamera } from './cameraStream.js';

type Point = { x: number; y: number; z: number };
type Observation = { points: Point[] | undefined; palmScale: number; pinch: boolean; pinchRatio: number; pointing: boolean; now: number };
type Assets = { wasm: string; model: string; loader?: string; binary?: string };

export function createHandReadout(delegate: () => 'GPU' | 'CPU' | null) {
  const frames: number[] = [];
  let samples = 0, absent = 0;
  return {
    sample(present: boolean, now: number) {
      samples++; if (!present) absent++;
      frames.push(now);
      while (frames.length > 2 && frames[1]! <= now - 1000) frames.shift();
    },
    reset() { frames.length = 0; samples = 0; absent = 0; },
    snapshot(offset: number, turn: number, now = performance.now()) {
      const span = frames.length > 1 ? frames[frames.length - 1]! - frames[0]! : 0;
      return Object.freeze({ delegate: delegate(), fps: now - (frames[frames.length - 1] ?? -Infinity) < 250 && span >= 1000 ? (frames.length - 1) * 1000 / span : 0,
        absentPercent: samples ? absent * 100 / samples : 0, offset, turn });
    }
  };
}

function createSharedTracking() {
  const camera = sharedCamera(() => navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }));
  const listeners = new Set<(sample: Observation) => void>();
  let video: HTMLVideoElement | null = null;
  let tracker: import('@mediapipe/tasks-vision').HandLandmarker | null = null;
  let animation = 0, videoFrame = 0, generation = 0, last = -1;
  let pending: Promise<void> | null = null;
  let delegate: 'GPU' | 'CPU' | null = null;
  async function start(stream: MediaStream, assets: Assets) {
    if (pending) return pending;
    if (tracker && video) return;
    const current = ++generation;
    pending = (async () => {
      const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision');
      const files = assets.loader && assets.binary ? { wasmLoaderPath: assets.loader, wasmBinaryPath: assets.binary } : await FilesetResolver.forVisionTasks(assets.wasm);
      const createHand = (delegate: 'GPU' | 'CPU') => HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: assets.model, delegate }, runningMode: 'VIDEO', numHands: 1
      });
      let hand: Awaited<ReturnType<typeof createHand>>;
      try { hand = await createHand('GPU'); delegate = 'GPU'; } catch { hand = await createHand('CPU'); delegate = 'CPU'; }
      if (current !== generation) { hand.close(); return; }
      tracker = hand;
      video = document.createElement('video'); video.muted = true; video.playsInline = true; video.srcObject = stream;
      await video.play();
      if (current !== generation) return;
      const schedule = () => {
        if (!video || !tracker) return;
        if (typeof video.requestVideoFrameCallback === 'function') videoFrame = video.requestVideoFrameCallback(tick);
        else animation = requestAnimationFrame(tick);
      };
      const tick = () => {
        if (!video || !tracker) return;
        if (video.readyState >= 2 && video.currentTime !== last) {
          last = video.currentTime;
          const now = performance.now();
          let points: Point[] | undefined;
          try { points = tracker.detectForVideo(video, now).landmarks[0]; }
          catch { stop(); console.warn('Hand tracking stopped. Start the camera again.'); return; }
          const distance = (a: number, b: number) => {
            const p = points?.[a], q = points?.[b];
            return p && q ? Math.hypot(p.x-q.x, p.y-q.y, p.z-q.z) : 0;
          };
          const palmScale = distance(0, 9);
          const pinchRatio = palmScale > 0 ? distance(4, 8) / palmScale : Infinity;
          const pointing = distance(0, 8) > distance(0, 6) * 1.08 && distance(0, 12) < distance(0, 10) * 1.15;
          const sample = { points, palmScale, pinch: pinchRatio <= .42, pinchRatio, pointing, now };
          listeners.forEach(listener => listener(sample));
        }
        schedule();
      };
      schedule();
    })();
    try { await pending; } finally { pending = null; }
  }
  function stop() {
    generation++; cancelAnimationFrame(animation);
    if (videoFrame && video?.cancelVideoFrameCallback) video.cancelVideoFrameCallback(videoFrame);
    videoFrame = 0;
    tracker?.close(); tracker = null; delegate = null;
    if (video) { video.srcObject = null; video = null; }
    last = -1; pending = null;
  }
  return { camera, createReadout: () => createHandReadout(() => delegate), async subscribe(stream: MediaStream, assets: Assets, listener: (sample: Observation) => void) {
    listeners.add(listener);
    try { await start(stream, assets); } catch (error) {
      listeners.delete(listener); if (!listeners.size) stop(); throw error;
    }
    return () => { listeners.delete(listener); if (!listeners.size) stop(); };
  } };
}
// The instruments engine and the application are bundled separately on the same page.
const globalTracking = globalThis as typeof globalThis & { augmentrartSharedTracking?: ReturnType<typeof createSharedTracking> };
export const sharedTracking = globalTracking.augmentrartSharedTracking ??= createSharedTracking();
