import { fetchArtist, type ArtistDetail, type GalleryPiece } from '../../api.js';

// The artist endpoint returns published pieces only, in gallery order.
export async function loadArtistWall(slug: string, read: typeof fetchArtist = fetchArtist) {
  const pieces: GalleryPiece[] = [];
  let artist: ArtistDetail['artist'] | undefined;
  do {
    const page = await read(slug, pieces.length);
    if (!page) return null;
    artist = page.artist;
    pieces.push(...page.pieces);
    if (!page.hasMore || !page.pieces.length) break;
  } while (true);
  return { artist, pieces };
}
