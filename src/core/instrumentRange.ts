export type InstrumentRange = { lowMidi: number; highMidi: number; notes: number[] };
export const DEFAULT_RANGE = { startOctave: 4, count: 1 };
export const START_OCTAVES = Array.from({ length: 9 }, (_, i) => i);
export const OCTAVE_COUNTS = [1, 2, 3, 4];
const clampInt = (n: number, fallback: number, low: number, high: number) =>
  Math.max(low, Math.min(high, Number.isFinite(n) ? Math.trunc(n) : fallback));

// C0 is MIDI 12. The final C is at most C9 (MIDI 120).
export function instrumentRange(startOctave: number, count: number): InstrumentRange {
  const start = clampInt(startOctave, 4, 0, 8);
  const octaves = clampInt(count, 1, 1, Math.min(4, 9 - start));
  const lowMidi = (start + 1) * 12, highMidi = lowMidi + octaves * 12;
  return { lowMidi, highMidi, notes: Array.from({ length: highMidi - lowMidi + 1 }, (_, i) => lowMidi + i) };
}
export function isBlackKey(midi: number) { return [1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12); }
export function rangeMidi(position: number, range: InstrumentRange) {
  const x = Math.max(0, Math.min(1, Number.isFinite(position) ? position : 0));
  return Math.round(range.lowMidi + x * (range.highMidi - range.lowMidi));
}
export function rangeSettings(startOctave: number, count: number) {
  const range = instrumentRange(startOctave, count);
  return { startOctave: range.lowMidi / 12 - 1, count: (range.highMidi - range.lowMidi) / 12 };
}
