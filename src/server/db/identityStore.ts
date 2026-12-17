import { storePool } from './pool.js';
import { Pool } from 'pg';
import type { ArtistProfile } from '../../core/artistProfile.js';

export type IdentityStore = {
  findByClerkUserId(userId: string): Promise<IdentityArtist | null>;
  createForClerkUserId(userId: string, profile: ArtistProfile): Promise<IdentityArtist | null | 'slug_taken'>;
  updateByClerkUserId(userId: string, profile: ArtistProfile & { photoPublic?: boolean; accent?: string | null }): Promise<IdentityArtist | null | 'slug_taken'>;
  refreshPhoto(userId: string, photoUrl: string | null): Promise<void>;
  softDeleteByClerkUserId(userId: string): Promise<boolean>;
};

export type IdentityArtist = ArtistProfile & { directoryListed: boolean; photoUrl: string | null; photoPublic: boolean; accent: string | null; deleted: boolean };

type ArtistRow = IdentityArtist;

export class PostgresIdentityStore implements IdentityStore {
  constructor(private readonly pool: Pool) {}

  async findByClerkUserId(userId: string): Promise<IdentityArtist | null> {
    const result = await this.pool.query<ArtistRow>(
      'SELECT slug, name, bio, directory_listed AS "directoryListed", photo_url AS "photoUrl", photo_public AS "photoPublic", accent, deleted_at IS NOT NULL AS deleted FROM artists WHERE clerk_user_id = $1 LIMIT 1', [userId],
    );
    return result.rows[0] ?? null;
  }

  async createForClerkUserId(userId: string, profile: ArtistProfile): Promise<IdentityArtist | null | 'slug_taken'> {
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

  async updateByClerkUserId(userId: string, profile: ArtistProfile & { photoPublic?: boolean; accent?: string | null }): Promise<IdentityArtist | null | 'slug_taken'> {
    try {
      const result = await this.pool.query<Pick<ArtistProfile, 'slug' | 'name' | 'bio'> & { directoryListed: boolean; photoUrl: string | null; photoPublic: boolean; accent: string | null }>(
        `UPDATE artists SET slug = $2, name = $3, bio = $4,
           directory_listed = COALESCE($5, directory_listed), photo_public = COALESCE($6, photo_public), accent = CASE WHEN $7 THEN $8 ELSE accent END
         WHERE clerk_user_id = $1 RETURNING slug, name, bio, directory_listed AS "directoryListed", photo_url AS "photoUrl", photo_public AS "photoPublic", accent`,
        [userId, profile.slug, profile.name, profile.bio, profile.directoryListed ?? null, profile.photoPublic ?? null, profile.accent !== undefined, profile.accent ?? null],
      );
      return result.rows[0] ? { ...result.rows[0], deleted: false } : null;
    } catch (error) {
      if (isSlugConflict(error)) return 'slug_taken';
      throw error;
    }
  }

  async softDeleteByClerkUserId(userId: string): Promise<boolean> {
    const result = await this.pool.query(
      'UPDATE artists SET deleted_at = NOW() WHERE clerk_user_id = $1 AND deleted_at IS NULL', [userId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async refreshPhoto(userId: string, photoUrl: string | null): Promise<void> {
    await this.pool.query('UPDATE artists SET photo_url = $2 WHERE clerk_user_id = $1 AND photo_url IS DISTINCT FROM $2', [userId, photoUrl]);
  }
}

function isSlugConflict(error: unknown): boolean {
  return !!error && typeof error === 'object' && 'code' in error &&
    error.code === '23505' && 'constraint' in error && error.constraint === 'artists_slug_key';
}

export function createPostgresIdentityStore(databaseUrl: string | Pool | undefined = process.env.DATABASE_URL): PostgresIdentityStore {
  if (!databaseUrl) throw new Error('DATABASE_URL is required to create the identity store');
  return new PostgresIdentityStore(storePool(databaseUrl));
}
