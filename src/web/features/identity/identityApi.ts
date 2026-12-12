import type { ArtistAccent } from '../../../core/artistAccent.js';
export type ArtistProfile = { slug: string; name: string; bio: string; directoryListed: boolean; photoUrl: string | null; photoPublic: boolean; accent: ArtistAccent | null };
export type ProfileField = 'name' | 'slug' | 'bio' | 'directoryListed' | 'photoPublic' | 'accent';

export class IdentityApiError extends Error {
  constructor(readonly status: number, readonly code: string, readonly field?: ProfileField) {
    super(code);
  }
}

async function requestProfile(token: string, method: 'GET' | 'PATCH', profile?: ArtistProfile): Promise<ArtistProfile> {
  const response = await fetch('/api/me', {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(profile ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(profile ? { body: JSON.stringify(profile) } : {}),
  });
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
  const response = await fetch('/api/me', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({})) as { error?: string };
    throw new IdentityApiError(response.status, result.error ?? 'request_failed');
  }
}
