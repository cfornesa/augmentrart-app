export type AdminArtist = { slug: string; name: string; deleted: boolean; directoryListed: boolean; pieceCount: number };
export type AdminPiece = {
  slug: string; title: string; artist: { slug: string; name: string; deleted: boolean };
  status: 'draft' | 'active' | 'archived'; deleted: boolean;
};

export type AdminPost = {
  slug: string; title: string; artist: { slug: string; name: string; deleted: boolean };
  status: 'draft' | 'published'; deleted: boolean;
};

export class AdminApiError extends Error {
  constructor(readonly status: number, readonly code: string) { super(code); }
}

async function request<T>(path: string, token?: string, method = 'GET', deleted?: boolean): Promise<T> {
  const response = await fetch(`/api/admin${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(deleted === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(deleted === undefined ? {} : { body: JSON.stringify({ deleted }) }),
  });
  const result = await response.json().catch(() => ({})) as { error?: string } & T;
  if (!response.ok) throw new AdminApiError(response.status, result.error ?? 'request_failed');
  return result;
}

export const adminApi = {
  check(token?: string) { return request<{ admin: true }>('/me', token); },
  async lists(token: string) {
    const [artists, pieces, posts] = await Promise.all([
      request<{ artists: AdminArtist[] }>('/artists', token),
      request<{ pieces: AdminPiece[] }>('/pieces', token),
      request<{ posts: AdminPost[] }>('/posts', token),
    ]);
    return { artists: artists.artists, pieces: pieces.pieces, posts: posts.posts };
  },
  async setArtistDeleted(token: string, slug: string, deleted: boolean) {
    const result = await request<{ artist: AdminArtist }>(`/artists/${encodeURIComponent(slug)}`, token, 'PATCH', deleted);
    return result.artist;
  },
  async setPieceDeleted(token: string, slug: string, deleted: boolean) {
    const result = await request<{ piece: AdminPiece }>(`/pieces/${encodeURIComponent(slug)}`, token, 'PATCH', deleted);
    return result.piece;
  },
  async setPostDeleted(token: string, slug: string, deleted: boolean) {
    const result = await request<{ post: AdminPost }>(`/posts/${encodeURIComponent(slug)}`, token, 'PATCH', deleted);
    return result.post;
  },
};
