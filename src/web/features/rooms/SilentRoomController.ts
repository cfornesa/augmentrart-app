import { createHandGrammar, type HandSample } from '../../../core/handGrammar.js';
import { moveRoom } from './movement.js';

export function createSilentRoomController() {
  let grammar = createHandGrammar();
  let last: ReturnType<typeof grammar> | null = null;
  let sampledAt = -Infinity, dx = 0, dy = 0;
  function sample(hand: HandSample, now: number) {
    last = grammar(hand, now);
    sampledAt = now;
    if (!hand.present || last.state === 'idle') { dx = dy = 0; }
    if (last.gesture === 'Look') { dx += last.x; dy += last.y; }
    return last.gesture === 'Zoom' ? last.zoom : 0;
  }
  return {
    sample,
    gesture(now = performance.now()) { return now >= sampledAt && now - sampledAt < 250 ? last?.gesture ?? null : null; },
    readout() { return { offset: dx, turnRate: dx * 150 }; },
    step(position: Parameters<typeof moveRoom>[0], yaw: number, extent: Parameters<typeof moveRoom>[4], elapsed: number, now = performance.now()) {
      if (!last || now - sampledAt >= 250 || now < sampledAt || last.state !== 'locked' || last.gesture === 'Zoom') return position;
      if (last.gesture === 'Orbit') { dx += last.x * elapsed / 180; dy += last.y * elapsed / 180; return position; }
      return moveRoom(position, yaw, last.x * elapsed, last.y * elapsed, extent);
    },
    look(now = performance.now()) {
      const result = now >= sampledAt && now - sampledAt < 250 ? { x: dx, y: dy } : { x: 0, y: 0 };
      dx = dy = 0; return result;
    },
    reset() { grammar = createHandGrammar(); last = null; sampledAt = -Infinity; dx = dy = 0; },
  };
}
