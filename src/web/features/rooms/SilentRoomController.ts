import { createHandGrammar, type HandSample } from '../../../core/handGrammar.js';
import { moveRoom, roomHandStep } from './movement.js';

export function createSilentRoomController() {
  const grammar = createHandGrammar();
  let last: ReturnType<typeof grammar> | null = null;
  let neutral: HandSample | null = null;
  let output: ReturnType<typeof roomHandStep> | null = null;
  let sampledAt: number | null = null;
  let neutralAt: number | null = null;
  function sample(hand: HandSample, now: number) {
    const prior = last?.state;
    last = grammar(hand, now);
    if (!hand.present || last.state === 'idle') {
      if (neutralAt === null || now < neutralAt || now - neutralAt > 300) {
        neutral = null; neutralAt = null;
      }
      output = null; sampledAt = null; return;
    }
    if (last.state !== 'look') {
      neutral = null; neutralAt = null; output = null; sampledAt = null; return;
    }
    if (!neutral || (prior !== 'look' && (neutralAt === null || now < neutralAt || now - neutralAt > 300))) {
      neutral = { ...hand }; neutralAt = now; output = null; sampledAt = now; return;
    }
    neutralAt = now;
    const dt = sampledAt === null ? 0 : Math.min(.1, Math.max(0, (now - sampledAt) / 1000));
    sampledAt = now;
    output = roomHandStep({ present: true, turn: hand.x - neutral.x, look: hand.y - neutral.y,
      sideways: 0, forward: 0 }, output, dt);
  }
  return {
    sample,
    step(position: Parameters<typeof moveRoom>[0], yaw: number, extent: Parameters<typeof moveRoom>[4], elapsed: number) {
      if (last?.state !== 'locked') return position;
      const { move } = roomHandStep({ present: true, turn: 0, look: 0,
        sideways: last.x, forward: -last.y - last.zoom }, null, elapsed / 180);
      return moveRoom(position, yaw, move.sideways, move.forward, extent);
    },
    look() {
      // The room view multiplies these rates by elapsed * 4 (720 units per second).
      return { x: (output?.rate.turn ?? 0) / 720, y: (output?.rate.look ?? 0) / 720 };
    },
    reset() { sample({ present: false, x: 0, y: 0, palmScale: 0, pinch: false }, 0); },
  };
}
