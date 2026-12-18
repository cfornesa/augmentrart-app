import type { ExhibitPosition } from './exhibitSlots.js';

export const SLOT_PITCH = 440;
export const ROOM_MARGIN = 220;

export type RoomExtent = { min: number; max: number };

export function roomLayout(count: number, slotPitch: number, margin: number) {
  const slots: ExhibitPosition[] = Array.from({ length: count }, (_, i) => ({
    x: (i - (count - 1) / 2) * slotPitch, z: -500,
  }));
  const extent: RoomExtent = count
    ? { min: slots[0]!.x - margin, max: slots[count - 1]!.x + margin }
    : { min: 0, max: 0 };
  return { wallLength: count * slotPitch + 2 * margin, slots, extent };
}
