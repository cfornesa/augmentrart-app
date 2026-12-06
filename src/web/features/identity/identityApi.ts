export type ArtistProfile = { slug: string; name: string; bio: string };
export type ProfileField = 'name' | 'slug' | 'bio';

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

export const fetchMyProfile = (token: string) => requestProfile(token, 'GET');
export const saveMyProfile = (token: string, profile: ArtistProfile) => requestProfile(token, 'PATCH', profile);
