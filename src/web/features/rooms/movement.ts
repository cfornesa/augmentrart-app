import type { RoomExtent } from '../../../core/roomLayout.js';
import { moveTo } from '../../../core/roomMove.js';
import type { ExhibitPosition } from '../../../core/exhibitSlots.js';

export type RoomDirection = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown';
export const isRoomDirection = (key: string): key is RoomDirection =>
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key);

export function moveRoom(position: ExhibitPosition, yaw: number, sideways: number, forward: number, extent: RoomExtent): ExhibitPosition {
  const angle = yaw * Math.PI / 180;
  return moveTo(position, {
    x: position.x + Math.cos(angle) * sideways - Math.sin(angle) * forward,
    z: position.z + Math.sin(angle) * sideways + Math.cos(angle) * forward,
  }, extent, true)[0]!;
}

export function directionStep(key: RoomDirection) {
  return { sideways: key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0,
    forward: key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0 };
}

// A tap is one step; the room repeats this same step while a control is held.
export function roomDirectionStep(position: ExhibitPosition, yaw: number, key: RoomDirection, extent: RoomExtent) {
  const direction = directionStep(key);
  return moveRoom(position, yaw, direction.sideways * 32, direction.forward * 32, extent);
}

type RoomHandState = { present: boolean; turn: number; look: number; sideways: number; forward: number };
type RoomHandOutput = {
  turn: number; look: number;
  rate: { turn: number; look: number };
  move: { sideways: number; forward: number };
};

// Ignore tracking noise near neutral, and ease capped rates to avoid abrupt turns.
const handDeadZone = .04;
const handGain = 1;
const handMaxRate = 108; // degrees per second
const handSmoothingSeconds = .12;
const movementUnitsPerSecond = 180;

export function handTurnTarget(value: number): number {
  return !Number.isFinite(value) || Math.abs(value) <= handDeadZone ? 0 :
    Math.sign(value) * Math.min(1, (Math.abs(value) - handDeadZone) * handGain / (1 - handDeadZone)) * handMaxRate;
}

export function roomHandStep(handState: RoomHandState, previous: RoomHandOutput | null, dt: number): RoomHandOutput {
  const zero = (): RoomHandOutput => ({ turn: 0, look: 0, rate: { turn: 0, look: 0 }, move: { sideways: 0, forward: 0 } });
  if (!handState.present || !Number.isFinite(dt) || dt <= 0) return zero();
  const target = handTurnTarget;
  const integrate = (value: number, old: number) => {
    const goal = target(value);
    if (goal === 0) return { rate: 0, delta: 0 };
    const decay = Math.exp(-dt / handSmoothingSeconds);
    return { rate: goal + (old - goal) * decay, delta: goal * dt + (old - goal) * handSmoothingSeconds * (1 - decay) };
  };
  const turn = integrate(handState.turn, previous?.rate.turn ?? 0);
  const look = integrate(handState.look, previous?.rate.look ?? 0);
  const distance = (value: number) => Number.isFinite(value) ? value * dt * movementUnitsPerSecond : 0;
  return { turn: turn.delta, look: look.delta, rate: { turn: turn.rate, look: look.rate },
    move: { sideways: distance(handState.sideways), forward: distance(handState.forward) } };
}

// Rotate the visitor around a wall slot, keeping the same distance to it.
export function orbitRoom(position: ExhibitPosition, target: ExhibitPosition, degrees: number, extent: RoomExtent) {
  const dx = position.x - target.x, dz = position.z - target.z;
  const r = Math.hypot(dx, dz);
  if (r < 1 || !Number.isFinite(degrees)) return { position, yaw: null };
  const bearing = Math.atan2(dx, dz) + degrees * Math.PI / 180;
  const next = { x: target.x + r * Math.sin(bearing), z: target.z + r * Math.cos(bearing) };
  if (next.x < extent.min || next.x > extent.max || next.z < -900 || next.z > 900)
    return { position, yaw: Math.atan2(dx, dz) * 180 / Math.PI };
  return { position: next, yaw: bearing * 180 / Math.PI };
}
