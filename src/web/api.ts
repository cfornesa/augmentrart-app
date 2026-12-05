export interface GalleryPiece {
  slug: string;
  title: string;
  description: string;
  artist: { slug: string; name: string };
  updatedAt: string;
}

export interface GalleryPage {
  pieces: GalleryPiece[];
  total: number;
  limit: number;
  offset: number;
}

export async function fetchGallery(limit = 24, offset = 0): Promise<GalleryPage> {
  const query = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  const response = await fetch(`/api/pieces?${query}`);
  if (!response.ok) throw new Error('Gallery request failed');
  return response.json() as Promise<GalleryPage>;
}
