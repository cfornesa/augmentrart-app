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
