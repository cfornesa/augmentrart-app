import { storePool } from './pool.js';
import { Pool, type PoolClient } from 'pg';
import { undoTarget, type VersionCode, type VersionNode } from '../../core/versionRules.js';

export type EditorVersion = { id: number; versionNumber: number; parentVersionId: number | null; createdAt: string };
export type EditorCurrentVersion = VersionCode & { id: number; versionNumber: number; thumbnailFileId?: string | null };
export type EditorPiece = { slug: string; title: string; status: 'draft' | 'active' | 'archived' };
export type EditorView = { piece: EditorPiece; version: EditorCurrentVersion; versions: EditorVersion[] };
export type EditorWriteResult = EditorView | 'not_found' | 'stale' | 'nothing_to_undo' | 'current_version';
export type EditorSaveProvenance = { prompt: string; vendor: string; model: string };
export type EditorStore = {
  read(artistId: number, slug: string): Promise<EditorView | null>;
  rename(artistId: number, slug: string, title: string): Promise<EditorPiece | null>;
  save(artistId: number, slug: string, baseVersionId: number, code: VersionCode, provenance?: EditorSaveProvenance): Promise<EditorWriteResult>;
  undo(artistId: number, slug: string): Promise<EditorWriteResult>;
  restore(artistId: number, slug: string, versionId: number): Promise<EditorWriteResult>;
  softDeleteVersion(artistId: number, slug: string, versionId: number): Promise<boolean | 'current_version' | 'not_found'>;
};

type VersionRow = { id: number; version_number: number; parent_version_id: number | null; deleted_at: Date | null; created_at: Date; html_code: string; css_code: string; generated_code: string; thumbnail_file_id?: string | null };
type PieceRow = { id: number; slug: string; title: string; status: EditorPiece['status']; current_version_id: number | null };

function versionFrom(row: VersionRow): EditorVersion {
  return { id: row.id, versionNumber: row.version_number, parentVersionId: row.parent_version_id, createdAt: row.created_at.toISOString() };
}

async function readWith(client: Pool | PoolClient, artistId: number, slug: string): Promise<EditorView | null> {
  const pieceResult = await client.query<PieceRow>(
    `SELECT p.id, p.slug, p.title, p.status, p.current_version_id
     FROM pieces p WHERE p.artist_id = $1 AND p.slug = $2 AND p.deleted_at IS NULL LIMIT 1`, [artistId, slug],
  );
  const piece = pieceResult.rows[0];
  if (!piece || piece.current_version_id === null) return null;
  const [currentResult, versionsResult] = await Promise.all([
    client.query<VersionRow>(
      `SELECT id, version_number, parent_version_id, deleted_at, created_at, html_code, css_code, generated_code, thumbnail_file_id
       FROM piece_versions WHERE piece_id = $1 AND id = $2 AND deleted_at IS NULL`, [piece.id, piece.current_version_id]),
    client.query<VersionRow>(
      `SELECT id, version_number, parent_version_id, deleted_at, created_at
       FROM piece_versions WHERE piece_id = $1 AND deleted_at IS NULL ORDER BY version_number DESC`, [piece.id]),
  ]);
  const current = currentResult.rows[0];
  if (!current) return null;
  return {
    piece: { slug: piece.slug, title: piece.title, status: piece.status },
    version: {
      id: current.id, versionNumber: current.version_number, thumbnailFileId: current.thumbnail_file_id ?? null,
      htmlCode: current.html_code, cssCode: current.css_code, generatedCode: current.generated_code,
    },
    versions: versionsResult.rows.map(versionFrom),
  };
}

// The caller holds the piece row lock and owns the transaction.
export async function writePieceVersion(client: PoolClient, pieceId: number, parentId: number, code: VersionCode, provenance?: EditorSaveProvenance, thumbnailFileId: string | null = null): Promise<void> {
  const next = await client.query<{ version_number: number }>('SELECT COALESCE(MAX(version_number), 0) + 1 AS version_number FROM piece_versions WHERE piece_id = $1', [pieceId]);
  const inserted = await client.query<{ id: number }>(
    `INSERT INTO piece_versions (piece_id, version_number, parent_version_id, html_code, css_code, generated_code, prompt, vendor, model, thumbnail_file_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
    [pieceId, next.rows[0]!.version_number, parentId, code.htmlCode, code.cssCode, code.generatedCode,
      provenance?.prompt ?? null, provenance?.vendor ?? null, provenance?.model ?? null, thumbnailFileId],
  );
  await client.query('UPDATE pieces SET current_version_id = $1, updated_at = NOW() WHERE id = $2', [inserted.rows[0]!.id, pieceId]);
}

export class PostgresEditorStore implements EditorStore {
  constructor(private readonly pool: Pool) {}

  read(artistId: number, slug: string) { return readWith(this.pool, artistId, slug); }

  async rename(artistId: number, slug: string, title: string): Promise<EditorPiece | null> {
    const result = await this.pool.query<EditorPiece>(
      `UPDATE pieces SET title = $3, updated_at = NOW()
       WHERE artist_id = $1 AND slug = $2 AND deleted_at IS NULL
       RETURNING slug, title, status`, [artistId, slug, title],
    );
    return result.rows[0] ?? null;
  }

  async save(artistId: number, slug: string, baseVersionId: number, code: VersionCode, provenance?: EditorSaveProvenance): Promise<EditorWriteResult> {
    return this.withLockedPiece(artistId, slug, async (client, piece) => {
      if (piece.current_version_id !== baseVersionId) return 'stale';
      await writePieceVersion(client, piece.id, baseVersionId, code, provenance);
      return (await readWith(client, artistId, slug))!;
    });
  }

  async undo(artistId: number, slug: string): Promise<EditorWriteResult> {
    return this.withLockedPiece(artistId, slug, async (client, piece) => {
      if (piece.current_version_id === null) return 'nothing_to_undo';
      const graph = await client.query<VersionNode>('SELECT id, parent_version_id AS "parentVersionId", deleted_at AS "deletedAt" FROM piece_versions WHERE piece_id = $1', [piece.id]);
      const target = undoTarget(piece.current_version_id, graph.rows);
      if (target === null) return 'nothing_to_undo';
      await client.query('UPDATE pieces SET current_version_id = $1, updated_at = NOW() WHERE id = $2', [target, piece.id]);
      return (await readWith(client, artistId, slug))!;
    });
  }

  async restore(artistId: number, slug: string, versionId: number): Promise<EditorWriteResult> {
    return this.withLockedPiece(artistId, slug, async (client, piece) => {
      const old = await client.query<VersionRow>(
        `SELECT id, version_number, parent_version_id, deleted_at, created_at, html_code, css_code, generated_code, thumbnail_file_id
         FROM piece_versions WHERE piece_id = $1 AND id = $2 AND deleted_at IS NULL`, [piece.id, versionId],
      );
      if (!old.rows[0] || piece.current_version_id === null) return 'not_found';
      await writePieceVersion(client, piece.id, piece.current_version_id, {
        htmlCode: old.rows[0]!.html_code, cssCode: old.rows[0]!.css_code, generatedCode: old.rows[0]!.generated_code,
      }, undefined, old.rows[0]!.thumbnail_file_id ?? null);
      return (await readWith(client, artistId, slug))!;
    });
  }

  async softDeleteVersion(artistId: number, slug: string, versionId: number): Promise<boolean | 'current_version' | 'not_found'> {
    return this.withLockedPiece(artistId, slug, async (client, piece) => {
      if (piece.current_version_id === versionId) return 'current_version';
      const result = await client.query(
        'UPDATE piece_versions SET deleted_at = NOW() WHERE piece_id = $1 AND id = $2 AND deleted_at IS NULL', [piece.id, versionId],
      );
      return (result.rowCount ?? 0) > 0;
    });
  }

  private async withLockedPiece<T>(artistId: number, slug: string, run: (client: PoolClient, piece: PieceRow) => Promise<T>): Promise<T | 'not_found'> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query<PieceRow>(
        `SELECT id, slug, title, status, current_version_id FROM pieces
         WHERE artist_id = $1 AND slug = $2 AND deleted_at IS NULL FOR UPDATE`, [artistId, slug],
      );
      const piece = result.rows[0];
      if (!piece) { await client.query('ROLLBACK'); return 'not_found'; }
      const value = await run(client, piece);
      if (value === 'stale' || value === 'nothing_to_undo' || value === 'current_version' || value === 'not_found' || value === false) await client.query('ROLLBACK');
      else await client.query('COMMIT');
      return value;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
  }
}

export function createPostgresEditorStore(databaseUrl: string | Pool | undefined = process.env.DATABASE_URL): PostgresEditorStore {
  if (!databaseUrl) throw new Error('DATABASE_URL is required to create the editor store');
  return new PostgresEditorStore(storePool(databaseUrl));
}
