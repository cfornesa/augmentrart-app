export type PostStatus = 'draft' | 'published';
export type Post = { slug: string; title: string; body: string; pieceSlug: string | null; status: PostStatus; versionId: number; artistSlug: string; updatedAt: string };
export type PostText = { title: string; body: string; pieceSlug: string | null };

export class PostsApiError extends Error {
  constructor(readonly status: number, readonly code: string) { super(code); }
}

async function request<T>(path: string, token?: string, method = 'GET', body?: object): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json().catch(() => ({})) as { error?: string } & T;
  if (!response.ok) throw new PostsApiError(response.status, result.error ?? 'request_failed');
  return result;
}

const owned = (slug: string) => `/writing/posts/${encodeURIComponent(slug)}`;

export const postsApi = {
  async list(token: string) { return (await request<{ posts: Post[] }>('/writing/posts', token)).posts; },
  async read(token: string, slug: string) { return (await request<{ post: Post }>(owned(slug), token)).post; },
  async create(token: string, text: PostText) { return (await request<{ post: Post }>('/writing/posts', token, 'POST', text)).post; },
  async save(token: string, slug: string, versionId: number, text: PostText) {
    return (await request<{ post: Post }>(`${owned(slug)}/versions`, token, 'POST', { ...text, versionId })).post;
  },
  async setStatus(token: string, slug: string, versionId: number, to: PostStatus) {
    return (await request<{ post: Post }>(`${owned(slug)}/status`, token, 'POST', { versionId, to })).post;
  },
  async remove(token: string, slug: string) { await request<{ deleted: true }>(owned(slug), token, 'DELETE'); },
  async readPublic(slug: string): Promise<Post | null> {
    try { return (await request<{ post: Post }>(`/posts/${encodeURIComponent(slug)}`)).post; }
    catch (error) {
      if (error instanceof PostsApiError && error.status === 404) return null;
      throw error;
    }
  },
};
