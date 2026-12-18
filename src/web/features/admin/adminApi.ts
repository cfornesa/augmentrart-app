import type { RoomLook } from '../../../core/roomLook.js';
export type AdminArtist = { slug: string; name: string; deleted: boolean; directoryListed: boolean; pieceCount: number };
export type AdminPiece = {
  slug: string; title: string; artist: { slug: string; name: string; deleted: boolean };
  status: 'draft' | 'active' | 'archived'; deleted: boolean;
};

export type AdminPost = {
  slug: string; title: string; artist: { slug: string; name: string; deleted: boolean };
  status: 'draft' | 'published'; deleted: boolean;
};

import { ApiError as AdminApiError, requestJson, apiFetch } from '../../request.js';
export { AdminApiError };

async function request<T>(path: string, token?: string, method = 'GET', deleted?: boolean): Promise<T> {
  return requestJson<T>(`/api/admin${path}`, token, method, deleted === undefined ? undefined : { deleted });
}

export const adminApi = {
  async getRoomLook(token: string) {
    return (await requestJson<{ look: RoomLook }>('/api/platform-room-look', token)).look;
  },
  async saveRoomLook(token: string, look: RoomLook) {
    return (await requestJson<{ look: RoomLook }>('/api/admin/room-look', token, 'PUT', look)).look;
  },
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
