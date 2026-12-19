export type EditorState = { htmlCode: string; cssCode: string; generatedCode: string };
export type EditorVersion = EditorState & { id: number; versionNumber: number; parentVersionId: number | null; createdAt: string };
export type EditorView = {
  piece: { slug: string; title: string; status: 'draft' | 'active' | 'archived' };
  version: EditorState & { id: number; versionNumber: number };
  versions: EditorVersion[];
};

export type EditorFile = { id: string; name: string; role: 'image' | 'model' | 'audio'; access: string };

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

export const editorApi = {
  files,
  aiStatus: (token: string) => ai<{ configured: boolean }>(token, '/status'),
  repairClicks: (token: string, slug: string, baseVersionId: number) => ai<EditorView>(token, `/pieces/${encodeURIComponent(slug)}/repairs/click-placement`, { baseVersionId }),
  read: (token: string, slug: string) => request<EditorView>(token, slug),
  rename: (token: string, slug: string, title: string) => request<{ piece: EditorView['piece'] }>(token, slug, '', 'PATCH', { title }),
  save: (token: string, slug: string, baseVersionId: number, state: EditorState) => request<EditorView>(token, slug, '/versions', 'POST', { baseVersionId, ...state }),
  edit: (token: string, slug: string, baseVersionId: number, target: string, prompt: string) =>
    ai<EditorView>(token, `/pieces/${encodeURIComponent(slug)}/edits`, { baseVersionId, target, prompt }),
  undo: (token: string, slug: string) => request<EditorView>(token, slug, '/undo', 'POST', {}),
  restore: (token: string, slug: string, versionId: number) => request<EditorView>(token, slug, '/restore', 'POST', { versionId }),
  remove: (token: string, slug: string, versionId: number) => request<void>(token, slug, `/versions/${versionId}`, 'DELETE'),
};
