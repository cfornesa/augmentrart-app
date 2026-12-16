export type EditorState = { htmlCode: string; cssCode: string; generatedCode: string };
export type EditorVersion = EditorState & { id: number; versionNumber: number; parentVersionId: number | null; createdAt: string };
export type EditorView = {
  piece: { slug: string; title: string; status: 'draft' | 'active' | 'archived' };
  version: EditorState & { id: number; versionNumber: number };
  versions: EditorVersion[];
};

export type EditorFile = { id: string; name: string; role: 'image' | 'model'; access: string };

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

// The editor's own read of the artist's files; features do not import each other.
async function files(token: string): Promise<EditorFile[]> {
  const response = await fetch('/api/uploads', { headers: { Authorization: `Bearer ${token}` } });
  const payload = await response.json().catch(() => ({})) as { files?: EditorFile[]; error?: string };
  if (!response.ok || !Array.isArray(payload.files)) throw new EditorApiError(response.status, payload.error ?? 'request_failed');
  return payload.files;
}

// The AI routes live outside the editor's own path.
async function ai<T>(token: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api/ai${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const payload = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new EditorApiError(response.status, payload.error ?? 'request_failed');
  return payload as T;
}

export const editorApi = {
  files,
  aiStatus: (token: string) => ai<{ configured: boolean }>(token, '/status'),
  repairClicks: (token: string, slug: string, baseVersionId: number) => ai<EditorView>(token, `/pieces/${encodeURIComponent(slug)}/repairs/click-placement`, { baseVersionId }),
  read: (token: string, slug: string) => request<EditorView>(token, slug),
  rename: (token: string, slug: string, title: string) => request<{ piece: EditorView['piece'] }>(token, slug, '', 'PATCH', { title }),
  save: (token: string, slug: string, baseVersionId: number, state: EditorState) => request<EditorView>(token, slug, '/versions', 'POST', { baseVersionId, ...state }),
  edit: (token: string, slug: string, baseVersionId: number, target: string, prompt: string) => fetch(`/api/ai/pieces/${encodeURIComponent(slug)}/edits`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ baseVersionId, target, prompt }),
  }).then(async (response) => {
    const payload = await response.json().catch(() => ({})) as EditorView & { error?: string };
    if (!response.ok) throw new EditorApiError(response.status, payload.error ?? 'request_failed');
    return payload;
  }),
  undo: (token: string, slug: string) => request<EditorView>(token, slug, '/undo', 'POST', {}),
  restore: (token: string, slug: string, versionId: number) => request<EditorView>(token, slug, '/restore', 'POST', { versionId }),
  remove: (token: string, slug: string, versionId: number) => request<void>(token, slug, `/versions/${versionId}`, 'DELETE'),
};
