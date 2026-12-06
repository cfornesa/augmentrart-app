import { Pool } from 'pg';
import type { ArtistProfile } from '../../core/artistProfile.js';

export type IdentityStore = {
  findByClerkUserId(userId: string): Promise<ArtistProfile | null>;
  createForClerkUserId(userId: string, profile: ArtistProfile): Promise<ArtistProfile | null | 'slug_taken'>;
  updateByClerkUserId(userId: string, profile: ArtistProfile): Promise<ArtistProfile | null | 'slug_taken'>;
};

type ArtistRow = ArtistProfile;

export class PostgresIdentityStore implements IdentityStore {
  constructor(private readonly pool: Pool) {}

  async findByClerkUserId(userId: string): Promise<ArtistProfile | null> {
    const result = await this.pool.query<ArtistRow>(
      'SELECT slug, name, bio FROM artists WHERE clerk_user_id = $1 LIMIT 1', [userId],
    );
    return result.rows[0] ?? null;
  }

  async createForClerkUserId(userId: string, profile: ArtistProfile): Promise<ArtistProfile | null | 'slug_taken'> {
    try {
      await this.pool.query(
        `INSERT INTO artists (clerk_user_id, slug, name, bio)
         VALUES ($1, $2, $3, $4) ON CONFLICT (clerk_user_id) DO NOTHING`,
        [userId, profile.slug, profile.name, profile.bio],
      );
    } catch (error) {
      if (isSlugConflict(error)) return 'slug_taken';
      throw error;
    }
    return this.findByClerkUserId(userId);
  }

  async updateByClerkUserId(userId: string, profile: ArtistProfile): Promise<ArtistProfile | null | 'slug_taken'> {
    try {
      const result = await this.pool.query<ArtistRow>(
        `UPDATE artists SET slug = $2, name = $3, bio = $4
         WHERE clerk_user_id = $1 RETURNING slug, name, bio`,
        [userId, profile.slug, profile.name, profile.bio],
      );
      return result.rows[0] ?? null;
    } catch (error) {
      if (isSlugConflict(error)) return 'slug_taken';
      throw error;
    }
  }
}

function isSlugConflict(error: unknown): boolean {
  return !!error && typeof error === 'object' && 'code' in error &&
    error.code === '23505' && 'constraint' in error && error.constraint === 'artists_slug_key';
}

export function createPostgresIdentityStore(databaseUrl = process.env.DATABASE_URL): PostgresIdentityStore {
  if (!databaseUrl) throw new Error('DATABASE_URL is required to create the identity store');
  return new PostgresIdentityStore(new Pool({ connectionString: databaseUrl }));
}
