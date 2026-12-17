import { apiFetch } from '../../request.js';
export type DirectoryArtist = { slug: string; name: string; bio: string };

export async function fetchDirectory(): Promise<DirectoryArtist[]> {
  const response = await apiFetch('/api/directory');
  if (!response.ok) throw new Error('directory_request_failed');
  const result = await response.json() as { artists: DirectoryArtist[] };
  return result.artists;
}
