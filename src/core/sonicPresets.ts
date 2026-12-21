export const SCALES: Record<string, readonly number[]> = {
  chromatic: [0,1,2,3,4,5,6,7,8,9,10,11],
  major: [0,2,4,5,7,9,11],
  minor: [0,2,3,5,7,8,10],
  pentatonic: [0,2,4,7,9],
};
export const VOICES = ['synth','amsynth','fmsynth','membranesynth','metalsynth','plucksynth','duosynth'] as const;
export const GENRES: Record<string, { voice: string; scale: string; effects: string[] }> = {
  ambient: { voice: 'duosynth', scale: 'minor', effects: ['flanger'] },
  electronic: { voice: 'fmsynth', scale: 'chromatic', effects: ['bitcrusher'] },
  acoustic: { voice: 'plucksynth', scale: 'pentatonic', effects: [] },
};
export type SonicMode = 'manual' | 'ambient' | 'step';
export function resolveSonic(settings: { voice?: string; scale?: string; genre?: string; effects?: string[]; mode?: string }) {
  const genre = GENRES[settings.genre ?? ''];
  return {
    voice: settings.voice ?? genre?.voice ?? 'synth',
    scale: settings.scale && SCALES[settings.scale] ? settings.scale : genre?.scale ?? 'chromatic',
    effects: settings.effects ?? genre?.effects ?? [],
    mode: (['ambient','step'].includes(settings.mode ?? '') ? settings.mode : 'manual') as SonicMode,
  };
}
export function stepNote(scale: readonly number[], root: number, state: number, rng: () => number): number {
  if (!scale.length) return root;
  const index = ((state + (rng() < .5 ? -1 : 1)) % scale.length + scale.length) % scale.length;
  return root + scale[index]!;
}
const MOVEMENT_MAP = {
  manual: { pitch: 'x', brightness: 'y' },
  ambient: { pitch: 'x', brightness: 'y' },
  step: { pitch: 'y', brightness: 'x' },
} as const;
export function movementSound(x: number, y: number, palmScale: number | undefined, present: boolean, mode: SonicMode = 'manual') {
  const clamp = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
  const axes = { x, y }, mapping = MOVEMENT_MAP[mode];
  return { midi: Math.round(48 + clamp(axes[mapping.pitch]) * 36), brightness: 1 - clamp(axes[mapping.brightness]),
    amount: present ? clamp((palmScale ?? .1) * 5) : 0 };
}

export function scaleMidi(midi: number, scale: readonly number[]): number {
  if (!scale.length) return midi;
  const candidates = Array.from({ length: 11 }, (_, i) => (Math.floor(midi / 12) - 5 + i) * 12)
    .flatMap(root => scale.map(n => root + n)).filter(n => n >= 0 && n <= 127);
  return candidates.reduce((best, n) => Math.abs(n - midi) < Math.abs(best - midi) ? n : best, candidates[0] ?? midi);
}

export const MIC_EFFECTS = [
  { key: 'distortion', name: 'Distortion' }, { key: 'chorus', name: 'Chorus' },
  { key: 'tremolo', name: 'Tremolo' }, { key: 'pitchshift', name: 'Pitch shift' },
  { key: 'bitcrusher', name: 'Bitcrusher' }, { key: 'flanger', name: 'Flanger' },
  { key: 'ringmodulator', name: 'Ring mod' },
] as const;
export const VISITOR_VOICES = ['Ambient', 'Movement', 'Melodic'] as const;
// Named presets use separate synthesis parameters while the original seven voices retain their families.
export const PIECE_INSTRUMENTS = [
  'Muted', 'Piano', 'Bright piano', 'Electric piano', 'Honky tonk', 'Harpsichord', 'Clavinet',
  'Celesta', 'Glockenspiel', 'Music box', 'Vibraphone', 'Marimba', 'Xylophone', 'Tubular bells',
  'Dulcimer', 'Drawbar organ', 'Percussive organ', 'Rock organ', 'Church organ', 'Reed organ',
  'Accordion', 'Harmonica', 'Bandoneon', 'Nylon guitar', 'Steel guitar', 'Jazz guitar',
  'Clean guitar', 'Muted guitar', 'Overdrive guitar', 'Distortion guitar', 'Acoustic bass',
  'Electric bass', 'Finger bass', 'Picked bass', 'Fretless bass', 'Slap bass', 'Synth bass',
  'Violin', 'Viola', 'Cello', 'Contrabass', 'Tremolo strings', 'Pizzicato strings', 'Harp',
  'Timpani', 'Strings', 'Synth strings', 'Choir', 'Voice', 'Trumpet', 'Trombone', 'Tuba',
  'Muted trumpet', 'French horn', 'Brass', 'Synth brass', 'Soprano sax', 'Alto sax',
  'Tenor sax', 'Baritone sax', 'Oboe', 'English horn', 'Bassoon', 'Clarinet', 'Piccolo',
  'Flute', 'Recorder', 'Pan flute', 'Bottle', 'Shakuhachi', 'Whistle', 'Ocarina',
  'Lead square', 'Lead saw', 'Lead sine', 'Warm pad', 'Bell pad', 'Atmosphere',
] as const;
export function namedVoicePreset(name: string) {
  const index = Math.max(0, (PIECE_INSTRUMENTS as readonly string[]).indexOf(name));
  return { oscillator: { type: (['sine', 'triangle', 'square', 'sawtooth'] as const)[index % 4]! },
    envelope: { attack: .005 + (index % 7) * .025, decay: .1 + (index % 5) * .08, sustain: .2 + (index % 6) * .12, release: .15 + (index % 8) * .09 } };
}

export const PIECE_INSTRUMENT_VALUES = PIECE_INSTRUMENTS.map(name => name.toLowerCase().replaceAll(' ', ''));
export function instrumentLabel(value: string) {
  return PIECE_INSTRUMENTS[PIECE_INSTRUMENT_VALUES.indexOf(value)] ?? value;
}
