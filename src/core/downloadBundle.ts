import type { InstrumentBinding } from './instrumentSignals.js';
import { zipSync, strToU8 } from 'fflate';

export function compressedZipPartSize(value: string | Uint8Array): number {
  const bytes = typeof value === 'string' ? strToU8(value) : value;
  const archive = zipSync({ part: bytes }, { level: 6 });
  return new DataView(archive.buffer, archive.byteOffset, archive.byteLength).getUint32(18, true);
}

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

// A voice preset changes the binding inside the shared engine. Tracking has separate files.
export type DownloadSelection = { keyboard: boolean; theremin: boolean; voices: boolean; camera: boolean };
export const FULL_SELECTION: DownloadSelection = { keyboard: true, theremin: true, voices: true, camera: true };
export function nonCameraSelection(selection: DownloadSelection): DownloadSelection {
  return { ...selection, theremin: false, camera: false };
}
export function selectDownload(selection: DownloadSelection, binding: InstrumentBinding | null) {
  if (!binding) return { binding: null, engine: false, tracking: false };
  const sound = (selection.keyboard || selection.theremin) &&
    (binding.soundInstrument ? selection.voices : binding.instrument !== 'none');
  const tracking = selection.theremin && binding.hand;
  const camera = selection.camera && binding.camera;
  const selected = sound || tracking || camera ? {
    ...binding, instrument: sound ? binding.instrument : 'none',
    soundInstrument: sound && selection.voices ? binding.soundInstrument : undefined,
    camera, hand: tracking, mic: false,
    controls: { piano: sound && selection.keyboard, theremin: sound && selection.theremin,
      camera, hand: tracking, sound }
  } : null;
  return { binding: selected, engine: Boolean(selected), tracking };
}

export type DownloadSizeParts = {
  code: number; media: number; chrome: number; model: number;
  engine: number; trackingEngine: number; loader: number; wasm: number; handModel: number;
};
export type SizedPiece = { regular: DownloadSizeParts; immersive: DownloadSizeParts;
  regularBinding: InstrumentBinding | null; immersiveBinding: InstrumentBinding | null };
export type DownloadSurface = 'regular' | 'immersive' | 'standalone';
export function estimateSize(piece: SizedPiece, surface: DownloadSurface, selection: DownloadSelection): number {
  const immersive = surface === 'immersive';
  const parts = immersive ? piece.immersive : piece.regular;
  const selected = selectDownload(selection, immersive ? piece.immersiveBinding : piece.regularBinding);
  const bindingBytes = selected.binding ? new TextEncoder().encode(JSON.stringify(selected.binding)).length : 0;
  return Math.ceil(parts.code + parts.media + parts.chrome +
    parts.model + bindingBytes +
    (selected.engine ? (selected.tracking ? parts.trackingEngine : parts.engine) : 0) +
    (selected.tracking ? parts.loader + parts.wasm + parts.handModel : 0));
}
export function parseSelection(value: unknown): DownloadSelection | null {
  if (typeof value !== 'string' || !/^[01]{4}$/.test(value)) return null;
  return { keyboard: value[0] === '1', theremin: value[1] === '1', voices: value[2] === '1', camera: value[3] === '1' };
}
export function selectionCode(value: DownloadSelection): string {
  return [value.keyboard, value.theremin, value.voices, value.camera].map(Number).join('');
}
