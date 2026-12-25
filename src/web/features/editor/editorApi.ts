import type { ReferenceImage } from '../../../core/aiRules.js';
import type { MediaIncompatibility, MediaRef } from '../../../core/mediaRules.js';
import { fetchPickerPage, type PickerFile, type PickerQuery } from '../../components/MediaPicker.js';
export type EditorState = { htmlCode: string; cssCode: string; generatedCode: string };
export type EditorVersion = EditorState & { id: number; versionNumber: number; parentVersionId: number | null; createdAt: string; thumbnailFileId?: string | null; mediaRefs?: MediaRef[] };
export type EditorView = {
  piece: { slug: string; title: string; status: 'draft' | 'active' | 'archived' };
  version: EditorVersion;
  versions: EditorVersion[];
};

export type EditorFile = PickerFile;

import { ApiError as EditorApiError, requestJson, apiFetch } from '../../request.js';
export { EditorApiError };

async function request<T>(token: string, slug: string, action = '', method = 'GET', body?: unknown): Promise<T> {
  return requestJson<T>(`/api/editor/pieces/${encodeURIComponent(slug)}${action}`, token, method, body);
}

// The editor's own read of the artist's files; features do not import each other.
async function files(token: string, query: PickerQuery) {
  return fetchPickerPage(token, query);
}

// The AI routes live outside the editor's own path.
async function ai<T>(token: string, path: string, body?: unknown): Promise<T> {
  return requestJson<T>(`/api/ai${path}`, token, body === undefined ? 'GET' : 'POST', body);
}

export class MediaSaveError extends EditorApiError {
  constructor(readonly problem: MediaIncompatibility) { super(422, 'media_incompatible'); }
}

export class DuplicatePieceTitleError extends EditorApiError {
  constructor(readonly title: string) { super(409, 'duplicate_title'); }
}

async function rename(token: string, slug: string, title: string): Promise<{ piece: EditorView['piece'] }> {
  const response = await apiFetch(`/api/editor/pieces/${encodeURIComponent(slug)}`, token, 'PATCH', { title });
  const result = await response.json().catch(() => ({})) as { piece?: EditorView['piece']; error?: string; title?: string };
  if (response.status === 409 && result.error === 'duplicate_title' && typeof result.title === 'string')
    throw new DuplicatePieceTitleError(result.title);
  if (!response.ok) throw new EditorApiError(response.status, result.error ?? 'request_failed');
  if (!result.piece) throw new EditorApiError(response.status, 'invalid_response');
  return { piece: result.piece };
}

async function save(token: string, slug: string, baseVersionId: number, state: EditorState, mediaRefs?: MediaRef[]): Promise<EditorView> {
  const response = await apiFetch(`/api/editor/pieces/${encodeURIComponent(slug)}/versions`, token, 'POST', { baseVersionId, ...state, mediaRefs });
  const result = await response.json().catch(() => ({})) as EditorView & { error?: string; title?: string; reason?: string };
  if (response.status === 422 && result.error === 'media_incompatible' && result.title && result.reason === 'piece_2d')
    throw new MediaSaveError({ title: result.title, reason: result.reason });
  if (!response.ok) throw new EditorApiError(response.status, result.error ?? 'request_failed');
  return result;
}

export const editorApi = {
  files,
  aiStatus: (token: string) => ai<{ configured: boolean }>(token, '/status'),
  repairClicks: (token: string, slug: string, baseVersionId: number) => ai<EditorView>(token, `/pieces/${encodeURIComponent(slug)}/repairs/click-placement`, { baseVersionId }),
  read: (token: string, slug: string) => request<EditorView>(token, slug),
  rename,
  save,
  edit: (token: string, slug: string, baseVersionId: number, target: string, prompt: string, image?: ReferenceImage) =>
    ai<EditorView>(token, `/pieces/${encodeURIComponent(slug)}/edits`, { baseVersionId, target, prompt, image }),
  undo: (token: string, slug: string) => request<EditorView>(token, slug, '/undo', 'POST', {}),
  restore: (token: string, slug: string, versionId: number) => request<EditorView>(token, slug, '/restore', 'POST', { versionId }),
  remove: (token: string, slug: string, versionId: number) => request<void>(token, slug, `/versions/${versionId}`, 'DELETE'),
};
