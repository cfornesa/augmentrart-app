export type PublishingPiece = {
  slug: string;
  title: string;
  description: string;
  status: 'draft' | 'active' | 'archived';
};

import { ApiError as PublishingApiError, requestJson, apiFetch } from '../../request.js';
export { PublishingApiError };

async function request<T>(token: string, slug: string, method = 'GET', body?: unknown): Promise<T> {
  return requestJson<T>(`/api/publishing/pieces/${encodeURIComponent(slug)}${method === 'POST' ? '/status' : ''}`, token, method, body);
}

export const publishingApi = {
  read: async (token: string, slug: string) => (await request<{ piece: PublishingPiece }>(token, slug)).piece,
  changeStatus: async (token: string, slug: string, to: PublishingPiece['status'], description?: string) =>
    (await request<{ piece: PublishingPiece }>(token, slug, 'POST', { to, ...(description === undefined ? {} : { description }) })).piece,
  saveDescription: async (token: string, slug: string, description: string) =>
    (await request<{ piece: PublishingPiece }>(token, slug, 'PATCH', { description })).piece,
};
