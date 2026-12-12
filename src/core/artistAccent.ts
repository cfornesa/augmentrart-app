export const ARTIST_ACCENTS = [
  { id: 'violet', name: 'Violet', color: '#cdbfff' },
  { id: 'coral', name: 'Coral', color: '#ff9f91' },
  { id: 'amber', name: 'Amber', color: '#ffd27a' },
  { id: 'mint', name: 'Mint', color: '#8fe3c1' },
  { id: 'sky', name: 'Sky', color: '#91d7ff' },
  { id: 'rose', name: 'Rose', color: '#ffadd2' },
] as const;

export type ArtistAccent = (typeof ARTIST_ACCENTS)[number]['id'];

export function isArtistAccent(value: unknown): value is ArtistAccent {
  return typeof value === 'string' && ARTIST_ACCENTS.some((accent) => accent.id === value);
}

export function artistAccentColor(value: string | null | undefined): string | undefined {
  return ARTIST_ACCENTS.find((accent) => accent.id === value)?.color;
}
