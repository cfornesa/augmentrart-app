import { MIC_EFFECTS } from './sonicPresets.js';

export type GalleryAtmosphere = { source: 'file'; fileId: string; mic: false | { effects: string[] } };

export function isGalleryAtmosphere(value: unknown): value is GalleryAtmosphere {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).some(key => !['source', 'fileId', 'mic'].includes(key)) ||
      v.source !== 'file' || typeof v.fileId !== 'string' || !/^[a-f0-9]{32}$/.test(v.fileId)) return false;
  if (v.mic === false) return true;
  if (!v.mic || typeof v.mic !== 'object') return false;
  const mic = v.mic as Record<string, unknown>;
  return Object.keys(mic).length === 1 && Array.isArray(mic.effects) &&
    new Set(mic.effects).size === mic.effects.length &&
    mic.effects.every(effect => MIC_EFFECTS.some(item => item.key === effect));
}

export function roomAtmospherePath(setting: GalleryAtmosphere | null | undefined, url: string | null | undefined, overlay: number | null) {
  return setting && overlay === null ? url ?? '' : '';
}
