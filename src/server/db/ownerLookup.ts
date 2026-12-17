import { storePool } from './pool.js';
import { Pool } from 'pg';

export type OwnerArtist = { id: number; deleted: boolean };
export type OwnerLookup = { findArtistByClerkUserId(userId: string): Promise<OwnerArtist | null> };

export class PostgresOwnerLookup implements OwnerLookup {
  constructor(private readonly pool: Pool) {}

  async findArtistByClerkUserId(userId: string): Promise<OwnerArtist | null> {
    const result = await this.pool.query<{ id: number; deleted_at: Date | null }>(
      'SELECT id, deleted_at FROM artists WHERE clerk_user_id = $1 LIMIT 1', [userId],
    );
    const row = result.rows[0];
    return row ? { id: row.id, deleted: row.deleted_at !== null } : null;
  }
}

export function createPostgresOwnerLookup(databaseUrl: string | Pool | undefined = process.env.DATABASE_URL): PostgresOwnerLookup {
  if (!databaseUrl) throw new Error('DATABASE_URL is required to create the owner lookup');
  return new PostgresOwnerLookup(storePool(databaseUrl));
}
