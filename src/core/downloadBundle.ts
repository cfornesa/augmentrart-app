import type { InstrumentBinding } from './instrumentSignals.js';

export const DOWNLOAD_FEATURES = ['instruments', 'camera', 'hand movements'] as const;
export type DownloadFeature = typeof DOWNLOAD_FEATURES[number];

// Omission preserves the legacy single-file download without an engine.
export function downloadBundle(features: readonly DownloadFeature[], settings: InstrumentBinding | null) {
  const instruments = features.includes('instruments') && Boolean(settings && settings.instrument !== 'none');
  const camera = features.includes('camera') && Boolean(settings?.camera);
  const hand = features.includes('camera') && features.includes('hand movements') && Boolean(settings?.hand);
  const effects = instruments ? settings?.effects ?? [] : [];
  const binding: InstrumentBinding | null = instruments || camera || hand ? {
    ...settings!, instrument: instruments ? settings!.instrument : 'none',
    camera, hand, effects, mic: false,
    mode: instruments ? settings!.mode : undefined,
  } : null;
  return { engine: Boolean(binding), camera, instruments, effects, hand, microphone: false as const, binding };
}

export function parseDownloadFeatures(value: unknown): DownloadFeature[] | null {
  if (typeof value !== 'string') return null;
  if (value === '') return [];
  const parts = value.split(',');
  return parts.every((part): part is DownloadFeature => DOWNLOAD_FEATURES.includes(part as DownloadFeature))
    && new Set(parts).size === parts.length ? parts : null;
}
