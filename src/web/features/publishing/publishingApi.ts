export type PublishingPiece = {
  slug: string;
  title: string;
  description: string;
  status: 'draft' | 'active' | 'archived';
};

export class PublishingApiError extends Error {
  constructor(readonly status: number, readonly code: string) { super(code); }
}

async function request<T>(token: string, slug: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`/api/publishing/pieces/${encodeURIComponent(slug)}${method === 'POST' ? '/status' : ''}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const payload = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new PublishingApiError(response.status, payload.error ?? 'request_failed');
  return payload as T;
}

export const publishingApi = {
  read: async (token: string, slug: string) => (await request<{ piece: PublishingPiece }>(token, slug)).piece,
  changeStatus: async (token: string, slug: string, to: PublishingPiece['status'], description?: string) =>
    (await request<{ piece: PublishingPiece }>(token, slug, 'POST', { to, ...(description === undefined ? {} : { description }) })).piece,
  saveDescription: async (token: string, slug: string, description: string) =>
    (await request<{ piece: PublishingPiece }>(token, slug, 'PATCH', { description })).piece,
};
