import { storePool } from './pool.js';
import { Pool } from 'pg';
import { makePieceSlug } from '../../core/pieceRules.js';
import { findTemplate } from '../../core/templates/index.js';
import type { AiPieceCode } from '../../core/aiRules.js';

export type WorkspacePiece = { slug: string; title: string; status: 'draft' | 'active' | 'archived'; updatedAt: string };
export type WorkspaceStore = {
  listOwnPieces(artistId: number): Promise<WorkspacePiece[]>;
  createDraft(artistId: number, title: string, templateId?: string, content?: {
    code?: AiPieceCode;
    provenance?: { prompt: string; vendor: string; model: string };
  }): Promise<{ slug: string }>;
  softDeleteOwnPiece(artistId: number, slug: string): Promise<boolean>;
};

export class PostgresWorkspaceStore implements WorkspaceStore {
  constructor(private readonly pool: Pool) {}

  async listOwnPieces(artistId: number): Promise<WorkspacePiece[]> {
    const result = await this.pool.query<{
      slug: string; title: string; status: WorkspacePiece['status']; updated_at: Date;
    }>(
      `SELECT slug, title, status, updated_at
       FROM pieces WHERE artist_id = $1 AND deleted_at IS NULL
       ORDER BY CASE status WHEN 'draft' THEN 1 WHEN 'active' THEN 2 ELSE 3 END, updated_at DESC, slug LIMIT 500`, [artistId],
    );
    return result.rows.map((row) => ({
      slug: row.slug, title: row.title, status: row.status, updatedAt: row.updated_at.toISOString(),
    }));
  }

  async createDraft(artistId: number, title: string, templateId?: string, content?: {
    code?: AiPieceCode;
    provenance?: { prompt: string; vendor: string; model: string };
  }): Promise<{ slug: string }> {
    const template = findTemplate(templateId ?? 'blank')!;
    const code = content?.code ?? template;
    const provenance = content?.provenance;
    for (let number = 1; ; number++) {
      const slug = makePieceSlug(title, number);
      const client = await this.pool.connect();
      try {
        await client.query('BEGIN');
        const inserted = await client.query<{ id: number }>(
          `INSERT INTO pieces (slug, artist_id, title, status, library)
           VALUES ($1, $2, $3, 'draft', $4) RETURNING id`, [slug, artistId, title, template.library],
        );
        const pieceId = inserted.rows[0]!.id;
        const version = await client.query<{ id: number }>(
          `INSERT INTO piece_versions (piece_id, version_number, html_code, css_code, generated_code, prompt, vendor, model)
           VALUES ($1, 1, $2, $3, $4, $5, $6, $7) RETURNING id`,
          [pieceId, code.htmlCode, code.cssCode, code.generatedCode, provenance?.prompt ?? null, provenance?.vendor ?? null, provenance?.model ?? null],
        );
        await client.query('UPDATE pieces SET current_version_id = $1 WHERE id = $2', [version.rows[0]!.id, pieceId]);
        await client.query('COMMIT');
        return { slug };
      } catch (error) {
        await client.query('ROLLBACK');
        if (isPieceSlugConflict(error)) continue;
        throw error;
      } finally {
        client.release();
      }
    }
  }

  async softDeleteOwnPiece(artistId: number, slug: string): Promise<boolean> {
    const result = await this.pool.query(
      `UPDATE pieces SET deleted_at = NOW(), updated_at = NOW()
       WHERE artist_id = $1 AND slug = $2 AND deleted_at IS NULL`, [artistId, slug],
    );
    return (result.rowCount ?? 0) > 0;
  }
}

function isPieceSlugConflict(error: unknown): boolean {
  return !!error && typeof error === 'object' && 'code' in error && error.code === '23505' &&
    'constraint' in error && error.constraint === 'pieces_slug_key';
}

export function createPostgresWorkspaceStore(databaseUrl: string | Pool | undefined = process.env.DATABASE_URL): PostgresWorkspaceStore {
  if (!databaseUrl) throw new Error('DATABASE_URL is required to create the workspace store');
  return new PostgresWorkspaceStore(storePool(databaseUrl));
}
