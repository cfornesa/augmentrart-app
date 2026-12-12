export type EditorState = { htmlCode: string; cssCode: string; generatedCode: string };
export type EditorVersion = EditorState & { id: number; versionNumber: number; parentVersionId: number | null; createdAt: string };
export type EditorView = {
  piece: { slug: string; title: string; status: 'draft' | 'active' | 'archived' };
  version: EditorState & { id: number; versionNumber: number };
  versions: EditorVersion[];
};

export class EditorApiError extends Error {
  constructor(readonly status: number, readonly code: string) { super(code); }
}

async function request<T>(token: string, slug: string, action = '', method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`/api/editor/pieces/${encodeURIComponent(slug)}${action}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new EditorApiError(response.status, payload.error ?? 'request_failed');
  return payload as T;
}

export const editorApi = {
  read: (token: string, slug: string) => request<EditorView>(token, slug),
  rename: (token: string, slug: string, title: string) => request<{ piece: EditorView['piece'] }>(token, slug, '', 'PATCH', { title }),
  save: (token: string, slug: string, baseVersionId: number, state: EditorState) => request<EditorView>(token, slug, '/versions', 'POST', { baseVersionId, ...state }),
  undo: (token: string, slug: string) => request<EditorView>(token, slug, '/undo', 'POST', {}),
  restore: (token: string, slug: string, versionId: number) => request<EditorView>(token, slug, '/restore', 'POST', { versionId }),
  remove: (token: string, slug: string, versionId: number) => request<void>(token, slug, `/versions/${versionId}`, 'DELETE'),
};
