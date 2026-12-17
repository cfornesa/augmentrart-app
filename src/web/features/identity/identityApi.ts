import type { ArtistAccent } from '../../../core/artistAccent.js';
export type ArtistProfile = { slug: string; name: string; bio: string; directoryListed: boolean; photoUrl: string | null; photoPublic: boolean; accent: ArtistAccent | null };
export type ProfileField = 'name' | 'slug' | 'bio' | 'directoryListed' | 'photoPublic' | 'accent';

import { ApiError as IdentityApiError, requestJson, apiFetch } from '../../request.js';
export { IdentityApiError };

async function requestProfile(token: string, method: 'GET' | 'PATCH', profile?: ArtistProfile): Promise<ArtistProfile> {
  const response = await apiFetch('/api/me', token, method, profile);
  const result = await response.json().catch(() => ({})) as {
    artist?: ArtistProfile;
    error?: string;
    field?: ProfileField;
  };
  if (!response.ok) throw new IdentityApiError(response.status, result.error ?? 'request_failed', result.field);
  if (!result.artist) throw new IdentityApiError(response.status, 'invalid_response');
  return result.artist;
}

export async function fetchMyProfile(token: string, method: 'GET' | 'DELETE' = 'GET'): Promise<ArtistProfile | void> {
  if (method === 'GET') return requestProfile(token, 'GET');
  await deleteMyAccount(token);
}
export const saveMyProfile = (token: string, profile: ArtistProfile) => requestProfile(token, 'PATCH', profile);

export async function deleteMyAccount(token: string): Promise<void> {
  const response = await apiFetch('/api/me', token, 'DELETE');
  if (!response.ok) {
    const result = await response.json().catch(() => ({})) as { error?: string };
    throw new IdentityApiError(response.status, result.error ?? 'request_failed');
  }
}
