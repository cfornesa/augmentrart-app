export interface GalleryPiece {
  slug: string;
  title: string;
  description: string;
  artist: { slug: string; name: string };
  updatedAt: string;
  thumbnailUrl: string | null;
}

export interface GalleryPage {
  pieces: GalleryPiece[];
  total: number;
  limit: number;
  offset: number;
}

import type { AdditionRecord } from '../core/pieceAdditions.js';
export interface PieceDetail extends Omit<GalleryPiece, 'updatedAt' | 'thumbnailUrl'> {
  additions?: AdditionRecord;
  surface?: import('../core/pieceSurface.js').PublicSurface;
  forkSource?: {title:string; slug:string|null};
  version: {
    versionNumber: number;
    htmlCode: string;
    cssCode: string;
    generatedCode: string;
  };
}

export interface ArtistDetail {
  artist: { slug: string; name: string; bio: string; photoUrl?: string | null; accent?: string | null };
  pieces: GalleryPiece[];
  hasMore?: boolean;
}

export async function fetchGallery(limit = 24, offset = 0, platformRoom = false): Promise<GalleryPage> {
  const query = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (platformRoom) query.set('room', 'platform');
  const response = await fetch(`/api/pieces?${query}`);
  if (!response.ok) throw new Error('Gallery request failed');
  return response.json() as Promise<GalleryPage>;
}

export async function fetchPiece(slug: string): Promise<PieceDetail | null> {
  const response = await fetch(`/api/pieces/${encodeURIComponent(slug)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Piece request failed');
  const result = (await response.json()) as { piece: PieceDetail };
  return result.piece;
}

export async function fetchArtist(slug: string, offset = 0): Promise<ArtistDetail | null> {
  const response = await fetch(`/api/artists/${encodeURIComponent(slug)}?limit=24&offset=${offset}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Artist request failed');
  return response.json() as Promise<ArtistDetail>;
}
