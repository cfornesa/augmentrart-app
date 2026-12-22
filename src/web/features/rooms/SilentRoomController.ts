import { createHandGrammar, createHandActivity, LOOK_YAW, HAND_GAP_MS, type HandSample } from '../../../core/handGrammar.js';
import { moveRoom } from './movement.js';

export function createSilentRoomController() {
  let grammar = createHandGrammar(), activity = createHandActivity();
  let lock: HandSample | null = null, previous: HandSample | null = null, offset = 0, turn = 0;
  let last: ReturnType<typeof grammar> | null = null;
  let sampledAt = -Infinity, dx = 0, dy = 0;
  function sample(hand: HandSample, now: number) {
    last = grammar(hand, now);
    sampledAt = now;
    activity.update(last, hand.present && Number.isFinite(hand.palmScale) && hand.palmScale > 0, now);
    if (!hand.present || last.state !== 'locked') {
      lock = null; offset = turn = 0;
      if (hand.present && last.state === 'look' && previous) {
        const x = hand.x - previous.x, y = hand.y - previous.y;
        offset = Math.hypot(x, y); turn = x * LOOK_YAW;
      }
    }
    else {
      lock ??= hand;
      const x = hand.x - lock.x, y = hand.y - lock.y;
      offset = Math.hypot(x, y); turn = x * LOOK_YAW;
    }
    previous = hand.present ? hand : null;
    if (!hand.present || last.state === 'idle') { dx = dy = 0; }
    if (last.state === 'look') { dx += last.x; dy += last.y; }
    return last.gesture === 'Zoom' ? last.zoom : 0;
  }
  return {
    sample,
    gesture(now = performance.now()) { return activity.value(now); },
    readout(now = performance.now()) { return now >= sampledAt && now - sampledAt < HAND_GAP_MS ? { offset, turn } : { offset: 0, turn: 0 }; },
    step(position: Parameters<typeof moveRoom>[0], yaw: number, extent: Parameters<typeof moveRoom>[4], elapsed: number, now = performance.now()) {
      if (!last || now - sampledAt >= HAND_GAP_MS || now < sampledAt || last.state !== 'locked' || last.gesture === 'Zoom') return position;
      if (last.gesture === 'Orbit') return position;
      return moveRoom(position, yaw, last.x * elapsed, last.y * elapsed, extent);
    },
    orbit(now = performance.now()) {
      if (!last || last.gesture !== 'Orbit' || now < sampledAt || now - sampledAt >= HAND_GAP_MS) return 0;
      return last.x;
    },
    look(now = performance.now()) {
      const result = now >= sampledAt && now - sampledAt < 250 ? { x: dx, y: dy } : { x: 0, y: 0 };
      dx = dy = 0; return result;
    },
    reset() { grammar = createHandGrammar(); activity = createHandActivity(); lock = previous = null; offset = turn = 0; last = null; sampledAt = -Infinity; dx = dy = 0; },
  };
}
