export type WorkspacePiece = {
  slug: string;
  title: string;
  status: 'draft' | 'active' | 'archived';
  updatedAt: string;
};

import { ApiError as WorkspaceApiError, requestJson, apiFetch } from '../../request.js';
export { WorkspaceApiError };

async function request<T>(token: string, method: 'GET' | 'POST' | 'DELETE', slug?: string, templateId?: string): Promise<T> {
  return requestJson<T>(`/api/workspace/pieces${slug ? `/${encodeURIComponent(slug)}` : ''}`, token, method, method === 'POST' ? { templateId } : undefined);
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
