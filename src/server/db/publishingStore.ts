import { storePool } from './pool.js';
import { Pool } from 'pg';
import { VersionCodeLimitError, writePieceVersion } from './editorStore.js';
import { isAllowedStatusMove, canPublish } from '../../core/publishRules.js';
import type { VersionCode } from '../../core/versionRules.js';
import type { PieceStatus } from '../../core/piece.js';

export type PublishingPiece = { slug: string; title: string; description: string; status: PieceStatus; currentVersionId: number | null };
export type PublishingWrite = Omit<PublishingPiece, 'currentVersionId'>;
export type PublishingStore = {
  read(artistId: number, slug: string): Promise<PublishingPiece | null>;
  changeStatus(artistId: number, slug: string, to: PieceStatus, description?: string): Promise<PublishingWrite | 'not_found' | 'not_allowed' | 'missing_version'>;
  saveAndPublish(artistId: number, slug: string, baseVersionId: number, code: VersionCode): Promise<PublishingWrite | 'not_found' | 'stale' | 'not_allowed'>;
  changeDescription(artistId: number, slug: string, description: string): Promise<PublishingWrite | null>;
};

type Row = { slug: string; title: string; description: string; status: PieceStatus; current_version_id: number | null };
function piece(row: Row): PublishingPiece { return { slug: row.slug, title: row.title, description: row.description, status: row.status, currentVersionId: row.current_version_id }; }
function written(row: Row): PublishingWrite { return { slug: row.slug, title: row.title, description: row.description, status: row.status }; }

export class PostgresPublishingStore implements PublishingStore {
  constructor(private readonly pool: Pool) {}

  async read(artistId: number, slug: string): Promise<PublishingPiece | null> {
    const result = await this.pool.query<Row>(
      `SELECT slug, title, description, status, current_version_id FROM pieces
       WHERE artist_id = $1 AND slug = $2 AND deleted_at IS NULL LIMIT 1`, [artistId, slug],
    );
    return result.rows[0] ? piece(result.rows[0]) : null;
  }

  async changeStatus(artistId: number, slug: string, to: PieceStatus, description?: string): Promise<PublishingWrite | 'not_found' | 'not_allowed' | 'missing_version'> {
    const result = await this.pool.query<Row>(
      `UPDATE pieces SET status = $3, description = CASE WHEN $4::boolean THEN $5 ELSE description END, updated_at = NOW()
       WHERE artist_id = $1 AND slug = $2 AND deleted_at IS NULL
         AND (($3 = 'active' AND status = 'draft' AND current_version_id IS NOT NULL)
           OR ($3 = 'draft' AND status IN ('active', 'archived'))
           OR ($3 = 'archived' AND status IN ('draft', 'active')))
       RETURNING slug, title, description, status, current_version_id`,
      [artistId, slug, to, description !== undefined, description ?? null],
    );
    if (result.rows[0]) return written(result.rows[0]);
    const current = await this.read(artistId, slug);
    if (!current) return 'not_found';
    if (to === 'active' && current.status === 'draft' && current.currentVersionId === null) return 'missing_version';
    return 'not_allowed';
  }

  async saveAndPublish(artistId: number, slug: string, baseVersionId: number, code: VersionCode): Promise<PublishingWrite | 'not_found' | 'stale' | 'not_allowed'> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const locked = await client.query<Row & { id: number }>(
        `SELECT id, slug, title, description, status, current_version_id FROM pieces
         WHERE artist_id = $1 AND slug = $2 AND deleted_at IS NULL FOR UPDATE`, [artistId, slug],
      );
      const current = locked.rows[0];
      if (!current) { await client.query('ROLLBACK'); return 'not_found'; }
      if (current.status !== 'active' && !isAllowedStatusMove(current.status, 'active')) {
        await client.query('ROLLBACK'); return 'not_allowed';
      }
      if (current.status === 'draft' && !canPublish(current.current_version_id)) {
        await client.query('ROLLBACK'); return 'not_allowed';
      }
      if (current.current_version_id !== baseVersionId) { await client.query('ROLLBACK'); return 'stale'; }
      await writePieceVersion(client, current.id, baseVersionId, code);
      const result = await client.query<Row>(
        `UPDATE pieces SET status = 'active', updated_at = NOW() WHERE id = $1
         RETURNING slug, title, description, status, current_version_id`, [current.id],
      );
      await client.query('COMMIT');
      return written(result.rows[0]!);
    } catch (error) {
      await client.query('ROLLBACK');
      if (error instanceof VersionCodeLimitError) return 'not_allowed';
      throw error;
    } finally { client.release(); }
  }

  async changeDescription(artistId: number, slug: string, description: string): Promise<PublishingWrite | null> {
    const result = await this.pool.query<Row>(
      `UPDATE pieces SET description = $3, updated_at = NOW()
       WHERE artist_id = $1 AND slug = $2 AND deleted_at IS NULL
       RETURNING slug, title, description, status, current_version_id`, [artistId, slug, description],
    );
    return result.rows[0] ? written(result.rows[0]) : null;
  }
}

export function createPostgresPublishingStore(databaseUrl: string | Pool | undefined = process.env.DATABASE_URL): PostgresPublishingStore {
  if (!databaseUrl) throw new Error('DATABASE_URL is required to create the publishing store');
  return new PostgresPublishingStore(storePool(databaseUrl));
}
