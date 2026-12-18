import { createHandGrammar, type HandSample } from '../../../core/handGrammar.js';
import { moveRoom } from './movement.js';

export function createSilentRoomController() {
  const grammar = createHandGrammar();
  let last: ReturnType<typeof grammar> | null = null;
  return {
    sample(sample: HandSample, now: number) { last = grammar(sample, now); },
    step(position: Parameters<typeof moveRoom>[0], yaw: number, extent: number, elapsed: number) {
      if (!last || last.state !== 'locked') return position;
      return moveRoom(position, yaw, last.x * elapsed, -last.y * elapsed - last.zoom * elapsed, extent);
    },
    look() { return last?.state === 'look' ? { x: last.x, y: last.y } : { x: 0, y: 0 }; },
    reset() { last = grammar({ present: false, x: 0, y: 0, palmScale: 0, pinch: false }, 0); },
  };
}
