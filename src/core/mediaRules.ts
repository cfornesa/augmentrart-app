import type { UploadRole } from './uploadRules.js';

export type Placement = { layer: 'over' | 'behind'; x: number; y: number } | { layer: 'background'; fit: 'contain' | 'cover' };
export type MediaRef = { fileId: string; intent: string; sortOrder: number; placement?: Placement };

function parsePlacement(value: unknown): Placement | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const p = value as Record<string, unknown>;
  const keys = Object.keys(p);
  if (p.layer === 'background' && keys.length === 2 && (p.fit === 'contain' || p.fit === 'cover'))
    return { layer: p.layer, fit: p.fit };
  const percent = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 100;
  if ((p.layer === 'over' || p.layer === 'behind') && keys.length === 3 && percent(p.x) && percent(p.y))
    return { layer: p.layer, x: p.x, y: p.y };
  return null;
}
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

export function detailsFields(value: unknown, role: UploadRole): { title: string; description: string; altText: string | null } | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const fields = value as Record<string, unknown>;
  if (typeof fields.title !== 'string' || typeof fields.description !== 'string') return null;
  const title = fields.title.trim();
  const description = fields.description.trim();
  const altText = fields.altText;
  if (!title || Array.from(title).length > 120 || Array.from(description).length > 2000) return null;
  if (role === 'audio') return altText === undefined || altText === null || altText === '' ? { title, description, altText: null } : null;
  if (typeof altText !== 'string' || !altText.trim() || Array.from(altText.trim()).length > 500) return null;
  return { title, description, altText: altText.trim() };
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
    const rawPlacement = (item as Record<string, unknown>).placement;
    const placement = rawPlacement === undefined ? undefined : parsePlacement(rawPlacement);
    if (placement === null) return null;
    refs.push({ fileId, intent: intent.trim(), sortOrder, ...(placement ? { placement } : {}) });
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
