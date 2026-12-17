import type { ExhibitPosition } from '../../../core/exhibitSlots.js';

export type RoomDirection = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown';
export const isRoomDirection = (key: string): key is RoomDirection =>
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key);

export function moveRoom(position: ExhibitPosition, yaw: number, sideways: number, forward: number, extent: number): ExhibitPosition {
  const angle = yaw * Math.PI / 180;
  return {
    x: Math.max(-extent, Math.min(extent, position.x + Math.cos(angle) * sideways - Math.sin(angle) * forward)),
    z: Math.max(-900, Math.min(900, position.z + Math.sin(angle) * sideways + Math.cos(angle) * forward)),
  };
}

export function directionStep(key: RoomDirection) {
  return { sideways: key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0,
    forward: key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0 };
}
