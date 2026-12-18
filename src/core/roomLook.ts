export const ROOM_FRAMES = ['classic', 'slim', 'dark'] as const;
export type RoomFrame = (typeof ROOM_FRAMES)[number];
export type RoomLook = { wall: string; floor: string; ceiling: string; frame: RoomFrame };
export const ROOM_LOOK_DEFAULTS: RoomLook = {
  wall: '#615b72', floor: '#564954', ceiling: '#403a4d', frame: 'classic',
};

function hex(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}
function frameName(value: unknown): value is RoomFrame {
  return ROOM_FRAMES.some(frame => frame === value);
}
export function validRoomLook(input: unknown): input is RoomLook {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return false;
  const x = input as Record<string, unknown>;
  return Object.keys(x).every(key => ['wall', 'floor', 'ceiling', 'frame'].includes(key))
    && hex(x.wall) && hex(x.floor) && hex(x.ceiling) && frameName(x.frame);
}
export function roomLook(input: unknown): RoomLook {
  const x = input && typeof input === 'object' ? input as Record<string, unknown> : {};
  return {
    wall: hex(x.wall) ? x.wall : ROOM_LOOK_DEFAULTS.wall,
    floor: hex(x.floor) ? x.floor : ROOM_LOOK_DEFAULTS.floor,
    ceiling: hex(x.ceiling) ? x.ceiling : ROOM_LOOK_DEFAULTS.ceiling,
    frame: frameName(x.frame) ? x.frame : ROOM_LOOK_DEFAULTS.frame,
  };
}
