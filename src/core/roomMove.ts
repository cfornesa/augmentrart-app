import type { RoomExtent } from './roomLayout.js';
import type { ExhibitPosition } from './exhibitSlots.js';

export function moveTo(position: ExhibitPosition, target: ExhibitPosition, extent: RoomExtent, reduced = false): ExhibitPosition[] {
  const end = { x: Math.max(extent.min, Math.min(extent.max, target.x)), z: Math.max(-900, Math.min(900, target.z)) };
  if (reduced) return [end];
  return Array.from({ length: 24 }, (_, i) => {
    const t = (i + 1) / 24;
    const ease = t * t * (3 - 2 * t);
    return { x: position.x + (end.x - position.x) * ease, z: position.z + (end.z - position.z) * ease };
  });
}

export function moveAction(input: string, focused: boolean) {
  if (input === 'piece') return focused ? 'open' : 'move';
  if (input === 'floor') return 'move';
  return 'cancel';
}
