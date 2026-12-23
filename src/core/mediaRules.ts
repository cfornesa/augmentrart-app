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

import { pieceKind } from './pieceKind.js';
import { explicitSetting } from './pieceRegistry.js';
import type { VersionCode } from './versionRules.js';

export type MediaAsset = { fileId: string; title: string; role: 'image' | 'model' };
export type MediaIncompatibility = { title: string; reason: 'piece_2d' };

function hasContent(code: VersionCode): boolean {
  const html = code.htmlCode.replace(/<div\b(?=[^>]*\bid\s*=\s*(["'])augmentrart-settings\1)[^>]*>[\s\S]*?<\/div\s*>/gi, '');
  return Boolean(html.trim() || code.cssCode.trim() || code.generatedCode.trim());
}

// Check newly added references only. Existing references remain editable.
export function incompatibleMedia(base: VersionCode, result: VersionCode, added: readonly MediaAsset[]): MediaIncompatibility | null {
  const model = added.find(asset => asset.role === 'model');
  if (!model) return null;
  const resultIs2d = pieceKind(result) === '2d' && (hasContent(result) || explicitSetting(result.htmlCode, 'piece-kind') === '2d');
  const baseIs2d = hasContent(base) && pieceKind(base) === '2d';
  return resultIs2d || baseIs2d ? { title: model.title, reason: 'piece_2d' } : null;
}

export function mediaIncompatibilityMessage(problem: MediaIncompatibility): string {
  return `${problem.title} is a 3D model, and this piece is 2D. Set Piece kind to 3D, save, then add it.`;
}

export type PromptMedia = MediaRef & { title: string; altText: string; role: 'image' | 'model' };

export function mediaOutputValid(code: VersionCode, refs: readonly PromptMedia[]): boolean {
  return !refs.some(ref => ref.role === 'model') || pieceKind(code) === '3d';
}

export function preservesFileAddresses(base: VersionCode, result: VersionCode, protectedAddresses?: readonly string[]): boolean {
  const addresses = (code: VersionCode) => new Set(
    (code.htmlCode + '\n' + code.cssCode + '\n' + code.generatedCode).match(/\/files\/[a-f0-9]{32}(?![a-f0-9])/g) ?? [],
  );
  const next = addresses(result);
  return [...addresses(base)].filter(address => !protectedAddresses || protectedAddresses.includes(address))
    .every(address => next.has(address));
}
