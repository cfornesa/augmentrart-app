import { storePool } from './pool.js';
import { Pool } from 'pg';

export type DirectoryArtist = { slug: string; name: string; bio: string; photoUrl?: string | null };

export interface DirectoryStore {
  listListedArtists(): Promise<DirectoryArtist[]>;
}

export class PostgresDirectoryStore implements DirectoryStore {
  constructor(private readonly pool: Pool) {}

  async listListedArtists(): Promise<DirectoryArtist[]> {
    const result = await this.pool.query<DirectoryArtist>(
      `SELECT slug, name, bio, CASE WHEN photo_public THEN photo_url ELSE NULL END AS "photoUrl" FROM artists
       WHERE directory_listed = TRUE AND deleted_at IS NULL
       ORDER BY name ASC LIMIT 200`,
    );
    return result.rows;
  }
}

export function createPostgresDirectoryStore(databaseUrl: string | Pool | undefined = process.env.DATABASE_URL): PostgresDirectoryStore {
  if (!databaseUrl) throw new Error('DATABASE_URL is required to create the directory store');
  return new PostgresDirectoryStore(storePool(databaseUrl));
}
