import type { UploadRole } from './uploadRules.js';

export type MediaRef = { fileId: string; intent: string; sortOrder: number };
export type MediaState = 'draft' | 'ready';
export const MAX_MEDIA_REFS = 10;
export const MAX_MEDIA_INTENT = 200;

export function mediaState(role: UploadRole, confirmedAt: string | Date | null | undefined): MediaState {
  return role === 'audio' || confirmedAt ? 'ready' : 'draft';
}

export function confirmationFields(value: unknown): { title: string; altText: string } | null {
  if (!value || typeof value !== 'object') return null;
  const { title, altText } = value as Record<string, unknown>;
  if (typeof title !== 'string' || typeof altText !== 'string') return null;
  const clean = { title: title.trim(), altText: altText.trim() };
  if (!clean.title || Array.from(clean.title).length > 120 || !clean.altText || Array.from(clean.altText).length > 500) return null;
  return clean;
}

export function parseMediaRefs(value: unknown): MediaRef[] | null {
  if (!Array.isArray(value) || value.length > MAX_MEDIA_REFS) return null;
  const refs: MediaRef[] = [];
  const seen = new Set<string>();
  for (const [sortOrder, item] of value.entries()) {
    if (!item || typeof item !== 'object') return null;
    const { fileId, intent } = item as Record<string, unknown>;
    if (typeof fileId !== 'string' || !/^[a-f0-9]{32}$/.test(fileId) || seen.has(fileId) ||
        typeof intent !== 'string' || Array.from(intent.trim()).length > MAX_MEDIA_INTENT) return null;
    seen.add(fileId);
    refs.push({ fileId, intent: intent.trim(), sortOrder });
  }
  return refs;
}

export function addedMediaIds(next: readonly MediaRef[], previous: readonly MediaRef[]): string[] {
  const carried = new Set(previous.map(ref => ref.fileId));
  return next.filter(ref => !carried.has(ref.fileId)).map(ref => ref.fileId);
}
