export type HandSample = { present: boolean; x: number; y: number; palmScale: number; pinch: boolean };
export type HandState = 'idle' | 'look' | 'candidate' | 'locked';
export type HandDelta = { x: number; y: number; zoom: number; state: HandState };

// Self-contained so the same rule can run inside the sandboxed document.
export function createHandGrammar() {
  let state: HandState = 'idle';
  let since = 0;
  let origin: HandSample | null = null;
  const dead = (n: number, zone: number) => Math.abs(n) <= zone ? 0 : Math.sign(n) * Math.min(1, (Math.abs(n) - zone) / (1 - zone));
  return (sample: HandSample, now: number): HandDelta => {
    const zero = (): HandDelta => ({ x: 0, y: 0, zoom: 0, state });
    if (!sample.present || ![sample.x, sample.y, sample.palmScale, now].every(Number.isFinite) || sample.palmScale <= 0) {
      state = 'idle'; origin = null; return zero();
    }
    if (!sample.pinch) {
      const previous = origin;
      const looking = state === 'look';
      state = state === 'locked' || state === 'candidate' ? 'idle' : 'look';
      origin = state === 'look' ? { ...sample } : null;
      if (!looking || !previous) return zero();
      return { x: dead(sample.x - previous.x, .003), y: dead(sample.y - previous.y, .003), zoom: 0, state };
    }
    if (state !== 'candidate' && state !== 'locked') {
      state = 'candidate'; since = now; origin = { ...sample }; return zero();
    }
    if (state === 'candidate') {
      if (now < since) { since = now; return zero(); }
      if (now - since < 400) return zero();
      state = 'locked'; origin = { ...sample }; return zero();
    }
    if (!origin) return zero();
    return { x: dead((sample.x - origin.x) * 2, .04), y: dead((sample.y - origin.y) * 2, .04),
      zoom: dead((sample.palmScale / origin.palmScale - 1) * 2, .05), state };
  };
}
