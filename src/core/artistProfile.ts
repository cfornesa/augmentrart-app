export interface ArtistProfile {
  slug: string;
  name: string;
  bio: string;
  directoryListed?: boolean;
}

export type ArtistProfileField = 'name' | 'slug' | 'bio' | 'directoryListed';

export function normalizeArtistName(name: string): string {
  return name.trim();
}

export function isValidArtistName(name: unknown): name is string {
  return typeof name === 'string' && name.trim().length >= 1 && name.trim().length <= 80;
}

export function isValidArtistSlug(slug: unknown): slug is string {
  return typeof slug === 'string' && slug.length >= 3 && slug.length <= 40 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && !['me', 'new', 'admin'].includes(slug);
}

export function isValidArtistBio(bio: unknown): bio is string {
  return typeof bio === 'string' && bio.length <= 500;
}

export function invalidArtistProfileField(profile: unknown): ArtistProfileField | null {
  if (!profile || typeof profile !== 'object') return 'name';
  const fields = profile as Record<string, unknown>;
  if (!isValidArtistName(fields.name)) return 'name';
  if (!isValidArtistSlug(fields.slug)) return 'slug';
  if (!isValidArtistBio(fields.bio)) return 'bio';
  if (fields.directoryListed !== undefined && typeof fields.directoryListed !== 'boolean') return 'directoryListed';
  return null;
}

export function makeArtistSlug(name: string): string {
  const slug = name.trim().toLowerCase()
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40).replace(/-$/g, '');
  return slug.length >= 3 && !['me', 'new', 'admin'].includes(slug) ? slug : 'artist';
}
