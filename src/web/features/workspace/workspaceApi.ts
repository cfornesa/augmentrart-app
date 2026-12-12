export type WorkspacePiece = {
  slug: string;
  title: string;
  status: 'draft' | 'active' | 'archived';
  updatedAt: string;
};

export class WorkspaceApiError extends Error {
  constructor(readonly status: number, readonly code: string) {
    super(code);
  }
}

async function request<T>(token: string, method: 'GET' | 'POST' | 'DELETE', slug?: string, templateId?: string): Promise<T> {
  const response = await fetch(`/api/workspace/pieces${slug ? `/${encodeURIComponent(slug)}` : ''}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(method === 'POST' ? { body: JSON.stringify({ templateId }) } : {}),
  });
  if (response.status === 204) return undefined as T;
  const result = await response.json().catch(() => ({})) as { pieces?: WorkspacePiece[]; piece?: { slug: string }; error?: string };
  if (!response.ok) throw new WorkspaceApiError(response.status, result.error ?? 'request_failed');
  return result as T;
}

export async function fetchWorkspacePieces(token: string): Promise<WorkspacePiece[]> {
  const result = await request<{ pieces?: WorkspacePiece[] }>(token, 'GET');
  if (!Array.isArray(result.pieces)) throw new WorkspaceApiError(200, 'invalid_response');
  return result.pieces;
}

export async function createWorkspacePiece(token: string, templateId: string): Promise<{ slug: string }> {
  const result = await request<{ piece?: { slug: string } }>(token, 'POST', undefined, templateId);
  if (!result.piece?.slug) throw new WorkspaceApiError(201, 'invalid_response');
  return result.piece;
}

export const deleteWorkspacePiece = (token: string, slug: string) => request<void>(token, 'DELETE', slug);
