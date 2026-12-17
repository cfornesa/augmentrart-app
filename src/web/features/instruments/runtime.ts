// Shared with the engine bundle through the bundler's injection point.
export function handMidi(x: number): number { return Math.round(48 + Math.max(0, Math.min(1, x)) * 36); }
declare global { var handMidi: (x: number) => number; }
