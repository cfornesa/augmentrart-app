import type { MediaRef, PromptMedia } from '../../core/mediaRules.js';
import { writePieceVersion, DuplicatePieceTitleError, type EditorSaveProvenance } from './editorStore.js';
import { storePool } from './pool.js';
import { Pool } from 'pg';
import { isPieceSlug, makePieceSlug, resolvePieceTitle } from '../../core/pieceRules.js';
import { findTemplate } from '../../core/templates/index.js';
import type { AiPieceCode } from '../../core/aiRules.js';

export class PieceSlugTakenError extends Error {
  constructor() { super('That address is taken.'); }
}

export type WorkspacePiece = { slug: string; title: string; status: 'draft' | 'active' | 'archived'; updatedAt: string };
export type WorkspaceStore = {
  resolveMedia?(artistId: number, refs: MediaRef[]): Promise<PromptMedia[]>;
  listOwnPieces(artistId: number): Promise<WorkspacePiece[]>;
  createDraft(artistId: number, title: string, templateId?: string, content?: {
    mediaRefs?: MediaRef[];
    code?: AiPieceCode;
    provenance?: EditorSaveProvenance;
  }, typedTitle?: boolean, requestedSlug?: string): Promise<{ slug: string }>;
  softDeleteOwnPiece(artistId: number, slug: string): Promise<boolean>;
};

export class PostgresWorkspaceStore implements WorkspaceStore {
  constructor(private readonly pool: Pool) {}

  async resolveMedia(artistId: number, refs: MediaRef[]): Promise<PromptMedia[]> {
    if (!refs.length) return [];
    const result = await this.pool.query<{ id: string; title: string; alt_text: string; role: 'image' | 'model' }>(
      `SELECT id, title, alt_text, role FROM files WHERE id = ANY($1::text[]) AND artist_id = $2
       AND deleted_at IS NULL AND confirmed_at IS NOT NULL AND role IN ('image', 'model')`,
      [refs.map(ref => ref.fileId), artistId],
    );
    return refs.flatMap(ref => {
      const file = result.rows.find(row => row.id === ref.fileId);
      return file ? [{ ...ref, title: file.title, altText: file.alt_text, role: file.role }] : [];
    });
  }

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
    mediaRefs?: MediaRef[];
    code?: AiPieceCode;
    provenance?: EditorSaveProvenance;
  }, typedTitle = false, requestedSlug?: string): Promise<{ slug: string }> {
    if (requestedSlug !== undefined && !isPieceSlug(requestedSlug)) throw new Error('Invalid piece address');
    const template = findTemplate(templateId ?? 'blank')!;
    const code = content?.code ?? template;
    const provenance = content?.provenance;
    for (let number = 1; ; number++) {
      const client = await this.pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('SELECT id FROM artists WHERE id = $1 FOR UPDATE', [artistId]);
        if (requestedSlug !== undefined) {
          const taken = await client.query('SELECT id FROM pieces WHERE slug = $1', [requestedSlug]);
          if (taken.rowCount) throw new PieceSlugTakenError();
        }
        const existing = await client.query<{ title: string }>('SELECT title FROM pieces WHERE artist_id = $1 AND deleted_at IS NULL', [artistId]);
        const resolved = resolvePieceTitle(title, existing.rows.map(row => row.title), typedTitle);
        if ('duplicate' in resolved) throw new DuplicatePieceTitleError(resolved.duplicate);
        const finalTitle = resolved.title;
        const slug = requestedSlug ?? makePieceSlug(finalTitle, number);
        const inserted = await client.query<{ id: number }>(
          `INSERT INTO pieces (slug, artist_id, title, status, library)
           VALUES ($1, $2, $3, 'draft', $4) RETURNING id`, [slug, artistId, finalTitle, template.library],
        );
        const pieceId = inserted.rows[0]!.id;
        await writePieceVersion(client, pieceId, null, code, provenance, null, content?.mediaRefs);
        await client.query('COMMIT');
        return { slug };
      } catch (error) {
        await client.query('ROLLBACK');
        if (isPieceSlugConflict(error)) {
          if (requestedSlug !== undefined) throw new PieceSlugTakenError();
          continue;
        }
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

export { DuplicatePieceTitleError } from './editorStore.js';

function isPieceSlugConflict(error: unknown): boolean {
  return !!error && typeof error === 'object' && 'code' in error && error.code === '23505' &&
    'constraint' in error && error.constraint === 'pieces_slug_key';
}

export function createPostgresWorkspaceStore(databaseUrl: string | Pool | undefined = process.env.DATABASE_URL): PostgresWorkspaceStore {
  if (!databaseUrl) throw new Error('DATABASE_URL is required to create the workspace store');
  return new PostgresWorkspaceStore(storePool(databaseUrl));
}
