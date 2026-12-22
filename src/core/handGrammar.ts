export type HandSample = { present: boolean; x: number; y: number; palmScale: number; pinch: boolean; pinchRatio?: number; pointing?: boolean };
export type HandState = 'idle' | 'look' | 'candidate' | 'locked';
export type HandGesture = 'Look' | 'Move' | 'Orbit' | 'Zoom';
export type HandDelta = { x: number; y: number; zoom: number; state: HandState; gesture: HandGesture | null };
export const WRIST_DEAD_ZONE = .008;
export const WRIST_ALPHA = .22;
export const PINCH_ENTER = .42;
export const PINCH_EXIT = .62;
export const PINCH_DWELL_MS = 160;

// The anchor advances on emission, preserving slow motion across the dead zone.
export function filterHandSample(sample: HandSample, previous: HandSample | null, alpha: number): HandSample {
  return previous ? { ...sample, x: previous.x + alpha * (sample.x - previous.x),
    y: previous.y + alpha * (sample.y - previous.y) } : { ...sample };
}

// Pass the filter and constants explicitly when serializing into a sandbox.
export function createHandGrammar(filter = filterHandSample, zone = WRIST_DEAD_ZONE,
  enter = PINCH_ENTER, exit = PINCH_EXIT, dwell = PINCH_DWELL_MS, alpha = WRIST_ALPHA) {
  let state: HandState = 'idle', since = 0, lastSeen = 0, pinched = false;
  let smoothed: HandSample | null = null, anchor: HandSample | null = null, prior: HandSample | null = null;
  let zoomPalm = 0;
  let pose: 'Move' | 'Orbit' = 'Move', openPointing: boolean | undefined;
  let gesture: HandGesture | null = null;
  return (sample: HandSample, now: number): HandDelta => {
    const zero = (): HandDelta => ({ x: 0, y: 0, zoom: 0, state, gesture });
    if (!sample.present || ![sample.x, sample.y, sample.palmScale, now].every(Number.isFinite) || sample.palmScale <= 0) {
      // Missing observations preserve a recent pinch without emitting motion.
      if (now < lastSeen || now - lastSeen > 250 || state === 'look') {
        state = 'idle'; pinched = false; anchor = prior = smoothed = null; gesture = null; openPointing = undefined;
      }
      gesture = null;
      return zero();
    }
    if (prior && (now < lastSeen || now - lastSeen > 250)) {
      state = 'idle'; pinched = false; anchor = prior = smoothed = null; gesture = null; openPointing = undefined;
    }
    lastSeen = now;
    const current = filter(sample, smoothed, alpha);
    smoothed = current;
    pinched = sample.pinchRatio === undefined ? sample.pinch :
      pinched ? sample.pinchRatio < exit : sample.pinchRatio <= enter;
    if (!pinched) {
      const looking = state === 'look';
      state = state === 'locked' || state === 'candidate' ? 'idle' : 'look';
      gesture = null;
      openPointing = sample.pointing;
      if (!looking || !anchor || state !== 'look') { anchor = current; prior = current; return zero(); }
      const x = current.x - anchor.x, y = current.y - anchor.y;
      const distance = Math.hypot(x, y);
      if (distance < zone) return zero();
      anchor = current; prior = current; gesture = 'Look';
      return { x, y, zoom: 0, state, gesture };
    }
    if (state !== 'candidate' && state !== 'locked') {
      pose = (openPointing ?? sample.pointing) === false ? 'Orbit' : 'Move';
      state = 'candidate'; since = now; anchor = prior = current; gesture = null; return zero();
    }
    if (state === 'candidate') {
      if (now < since) since = now;
      if (now - since < dwell) return zero();
      state = 'locked'; anchor = prior = current; zoomPalm = current.palmScale; gesture = pose; return zero();
    }
    if (!anchor || !prior) return zero();
    const zoom = current.palmScale / zoomPalm - 1;
    prior = current;
    if (Math.abs(zoom) >= .018) {
      gesture = 'Zoom';
      zoomPalm = current.palmScale;
      if (Math.abs((current.x - anchor.x) * 4) <= .12 && Math.abs((current.y - anchor.y) * 4) <= .12) anchor = current;
      return { x: 0, y: 0, zoom: Math.max(-.12, Math.min(.12, zoom)), state, gesture };
    }
    gesture = pose;
    const x = (current.x - anchor.x) * 4, y = (current.y - anchor.y) * 4;
    const dead = (v: number) => Math.abs(v) <= .12 ? 0 : Math.max(-1, Math.min(1, v));
    return { x: dead(x), y: dead(y), zoom: 0, state, gesture };
  };
}

export const HAND_GAP_MS = 250;
export const LOOK_YAW = 396;
export const LOOK_PITCH = 252;

// Labels describe recent input only. They never drive movement.
export function createHandActivity(gap = HAND_GAP_MS) {
  let seen = -Infinity, actionAt = -Infinity, action: HandGesture | null = null, locked = false, lockedPose: HandGesture | null = null;
  return {
    update(delta: HandDelta, present: boolean, now: number) {
      if (!present) { seen = -Infinity; locked = false; action = null; return; }
      seen = now;
      locked = delta.state === 'locked';
      if (locked && (delta.gesture === 'Move' || delta.gesture === 'Orbit')) lockedPose = delta.gesture;
      if (delta.gesture === 'Zoom' || delta.gesture === 'Look') {
        action = delta.gesture; actionAt = now;
      } else if (!locked && delta.state !== 'look') action = null;
      else if (locked && action !== 'Zoom') action = delta.gesture;
    },
    value(now: number): HandGesture | 'ready' | null {
      if (now < seen || now - seen >= gap) return null;
      if (action === 'Zoom' || action === 'Look') {
        if (now - actionAt < gap && (action === 'Zoom' ? locked : !locked)) return action;
        action = null;
      }
      return locked ? lockedPose : 'ready';
    }
  };
}
