import type { OwnerArtist, OwnerLookup } from './db/ownerLookup.js';

export type ArtistReaders = {
  readUserId(request: unknown): Promise<string | null> | string | null;
  lookup: OwnerLookup;
  configured: boolean;
};

export type RequireArtistResult =
  | { artistId: number }
  | { status: 401 | 404 | 410 | 503; error: 'unauthorized' | 'no_artist' | 'account_deleted' | 'auth_not_configured' };

export async function requireArtist(request: unknown, readers: ArtistReaders): Promise<RequireArtistResult> {
  if (!readers.configured) return { status: 503, error: 'auth_not_configured' };
  const userId = await readers.readUserId(request);
  if (!userId) return { status: 401, error: 'unauthorized' };
  const artist: OwnerArtist | null = await readers.lookup.findArtistByClerkUserId(userId);
  if (!artist) return { status: 404, error: 'no_artist' };
  if (artist.deleted) return { status: 410, error: 'account_deleted' };
  return { artistId: artist.id };
}

export async function artistIdOrRespond(request: unknown, response: import('express').Response, readers: ArtistReaders): Promise<number | null> {
  const result = await requireArtist(request, readers);
  if ('artistId' in result) return result.artistId;
  response.status(result.status).json({ error: result.error });
  return null;
}
