import type { MediaIncompatibility, MediaRef } from '../../../core/mediaRules.js';
import type { PickerFile } from '../../components/MediaPicker.js';
export type EditorState = { htmlCode: string; cssCode: string; generatedCode: string };
export type EditorVersion = EditorState & { id: number; versionNumber: number; parentVersionId: number | null; createdAt: string };
export type EditorView = {
  piece: { slug: string; title: string; status: 'draft' | 'active' | 'archived' };
  version: EditorState & { id: number; versionNumber: number; mediaRefs?: MediaRef[] };
  versions: EditorVersion[];
};

export type EditorFile = PickerFile;

import { ApiError as EditorApiError, requestJson, apiFetch } from '../../request.js';
export { EditorApiError };

async function request<T>(token: string, slug: string, action = '', method = 'GET', body?: unknown): Promise<T> {
  return requestJson<T>(`/api/editor/pieces/${encodeURIComponent(slug)}${action}`, token, method, body);
}

// The editor's own read of the artist's files; features do not import each other.
async function files(token: string): Promise<EditorFile[]> {
  const result = await requestJson<{ files: EditorFile[] }>('/api/uploads', token);
  if (!Array.isArray(result.files)) throw new EditorApiError(200, 'invalid_response');
  return result.files;
}

// The AI routes live outside the editor's own path.
async function ai<T>(token: string, path: string, body?: unknown): Promise<T> {
  return requestJson<T>(`/api/ai${path}`, token, body === undefined ? 'GET' : 'POST', body);
}

export class MediaSaveError extends EditorApiError {
  constructor(readonly problem: MediaIncompatibility) { super(422, 'media_incompatible'); }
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
  rename: (token: string, slug: string, title: string) => request<{ piece: EditorView['piece'] }>(token, slug, '', 'PATCH', { title }),
  save,
  edit: (token: string, slug: string, baseVersionId: number, target: string, prompt: string) =>
    ai<EditorView>(token, `/pieces/${encodeURIComponent(slug)}/edits`, { baseVersionId, target, prompt }),
  undo: (token: string, slug: string) => request<EditorView>(token, slug, '/undo', 'POST', {}),
  restore: (token: string, slug: string, versionId: number) => request<EditorView>(token, slug, '/restore', 'POST', { versionId }),
  remove: (token: string, slug: string, versionId: number) => request<void>(token, slug, `/versions/${versionId}`, 'DELETE'),
};
