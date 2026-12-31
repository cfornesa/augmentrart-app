import { applyPlacement, stripManagedPlacement } from '../../core/mediaPlacement.js';
import { invalidVersionField } from '../../core/versionRules.js';
import { addedMediaIds, incompatibleMedia, parseMediaRefs, type MediaAsset, type MediaIncompatibility, type MediaRef } from '../../core/mediaRules.js';
import { isSettingOnlyChange, readSetting, writeSetting } from '../../core/pieceRegistry.js';
import { publicPieceSql } from './publicPiece.js';
import { storePool } from './pool.js';
import { Pool, type PoolClient } from 'pg';
import { undoTarget, type VersionCode, type VersionNode } from '../../core/versionRules.js';
import { resolvePieceTitle } from '../../core/pieceRules.js';

export type EditorVersion = { id: number; versionNumber: number; parentVersionId: number | null; createdAt: string };
export type EditorCurrentVersion = VersionCode & { id: number; versionNumber: number; thumbnailFileId?: string | null; prompt?: string | null; mediaRefs?: MediaRef[] };
export type EditorPiece = { slug: string; title: string; status: 'draft' | 'active' | 'archived' };
export type EditorView = { piece: EditorPiece; version: EditorCurrentVersion; versions: EditorVersion[] };
export type EditorWriteResult = EditorView | 'not_found' | 'stale' | 'nothing_to_undo' | 'current_version' | 'invalid_media_refs';
export class VersionCodeLimitError extends Error {
  constructor() { super('code_limit'); }
}
export class MediaIncompatibleError extends Error {
  constructor(readonly problem: MediaIncompatibility) { super('media_incompatible'); }
}
export type EditorSaveProvenance = { prompt: string; vendor: string; model: string;
  completedRun?: { id: number; inputTokens?: number | null; outputTokens?: number | null } };
export type EditorStore = {
  read(artistId: number, slug: string): Promise<EditorView | null>;
  readPublicDownload?(slug: string): Promise<{ artistId: number; view: EditorView } | null>;
  rename(artistId: number, slug: string, title: string): Promise<EditorPiece | null>;
  save(artistId: number, slug: string, baseVersionId: number, code: VersionCode, provenance?: EditorSaveProvenance, mediaRefs?: MediaRef[]): Promise<EditorWriteResult>;
  undo(artistId: number, slug: string): Promise<EditorWriteResult>;
  restore(artistId: number, slug: string, versionId: number): Promise<EditorWriteResult>;
  softDeleteVersion(artistId: number, slug: string, versionId: number): Promise<boolean | 'current_version' | 'not_found'>;
};

type VersionRow = { id: number; version_number: number; parent_version_id: number | null; deleted_at: Date | null; created_at: Date; html_code: string; css_code: string; generated_code: string; thumbnail_file_id?: string | null; prompt?: string | null; vendor?: string | null; model?: string | null; media_refs?: MediaRef[] };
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
      `SELECT id, version_number, parent_version_id, deleted_at, created_at, html_code, css_code, generated_code, thumbnail_file_id, prompt, media_refs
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
      mediaRefs: current.media_refs ?? [], prompt: current.prompt ?? null, id: current.id, versionNumber: current.version_number, thumbnailFileId: current.thumbnail_file_id ?? null,
      htmlCode: current.html_code, cssCode: current.css_code, generatedCode: current.generated_code,
    },
    versions: versionsResult.rows.map(versionFrom),
  };
}

// The caller holds the piece row lock and owns the transaction.
export async function writePieceVersion(client: PoolClient, pieceId: number, parentId: number | null, code: VersionCode, provenance?: EditorSaveProvenance, thumbnailFileId: string | null = null, mediaRefs?: MediaRef[]): Promise<void> {
  const refs = mediaRefs ?? (parentId === null ? [] :
    (await client.query<{ media_refs: MediaRef[] }>('SELECT media_refs FROM piece_versions WHERE id = $1', [parentId])).rows[0]?.media_refs ?? []);
  const placed = applyPlacement(code, refs);
  if (invalidVersionField(placed)) throw new VersionCodeLimitError();
  const next = await client.query<{ version_number: number }>('SELECT COALESCE(MAX(version_number), 0) + 1 AS version_number FROM piece_versions WHERE piece_id = $1', [pieceId]);
  const inserted = await client.query<{ id: number }>(
    `INSERT INTO piece_versions (piece_id, version_number, parent_version_id, html_code, css_code, generated_code, prompt, vendor, model, thumbnail_file_id, media_refs)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
       COALESCE($11::jsonb, (SELECT media_refs FROM piece_versions WHERE id = $3), '[]'::jsonb)) RETURNING id`,
    [pieceId, next.rows[0]!.version_number, parentId, placed.htmlCode, placed.cssCode, placed.generatedCode,
      provenance?.prompt ?? null, provenance?.vendor ?? null, provenance?.model ?? null, thumbnailFileId, JSON.stringify(refs)],
  );
  await client.query('UPDATE pieces SET current_version_id = $1, updated_at = NOW() WHERE id = $2', [inserted.rows[0]!.id, pieceId]);
  if (provenance?.completedRun) {
    const run = provenance.completedRun;
    const result = await client.query(
      "UPDATE ai_runs SET status = 'done', error = NULL, input_tokens = $2, output_tokens = $3, finished_at = NOW() WHERE id = $1 AND status = 'running'",
      [run.id, run.inputTokens ?? null, run.outputTokens ?? null],
    );
    if (result.rowCount !== 1) throw new Error('ai_run_not_running');
  }
}

export class PostgresEditorStore implements EditorStore {
  constructor(readonly pool: Pool) {}

  read(artistId: number, slug: string) { return readWith(this.pool, artistId, slug); }

  async readPublicDownload(slug: string) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
      const row = (await client.query<{ artist_id: number }>(
        `SELECT p.artist_id FROM pieces p JOIN artists a ON a.id = p.artist_id
         WHERE p.slug = $1 AND ${publicPieceSql()}`, [slug])).rows[0];
      if (!row) return null;
      const view = await readWith(client, row.artist_id, slug);
      return view?.piece.status === 'active' ? { artistId: row.artist_id, view } : null;
    } finally { await client.query('ROLLBACK'); client.release(); }
  }

  async rename(artistId: number, slug: string, title: string): Promise<EditorPiece | null> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT id FROM artists WHERE id = $1 FOR UPDATE', [artistId]);
      const current = await client.query<{ id: number }>('SELECT id FROM pieces WHERE artist_id = $1 AND slug = $2 AND deleted_at IS NULL FOR UPDATE', [artistId, slug]);
      if (!current.rows[0]) { await client.query('ROLLBACK'); return null; }
      const existing = await client.query<{ title: string }>('SELECT title FROM pieces WHERE artist_id = $1 AND deleted_at IS NULL AND slug <> $2', [artistId, slug]);
      const resolved = resolvePieceTitle(title, existing.rows.map(row => row.title), true);
      if ('duplicate' in resolved) throw new DuplicatePieceTitleError(resolved.duplicate);
      const result = await client.query<EditorPiece>(
        `UPDATE pieces SET title = $3, updated_at = NOW() WHERE artist_id = $1 AND slug = $2 AND deleted_at IS NULL
         RETURNING slug, title, status`, [artistId, slug, resolved.title],
      );
      await client.query('COMMIT');
      return result.rows[0] ?? null;
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  }

  async save(artistId: number, slug: string, baseVersionId: number, code: VersionCode, provenance?: EditorSaveProvenance, mediaRefs?: MediaRef[]): Promise<EditorWriteResult> {
    return this.withLockedPiece(artistId, slug, async (client, piece) => {
      if (piece.current_version_id !== baseVersionId) return 'stale';
      const previous = await client.query<{ media_refs: MediaRef[] }>('SELECT media_refs FROM piece_versions WHERE id = $1', [baseVersionId]);
      const oldRefs = previous.rows[0]?.media_refs ?? [];
      let checkedRefs: MediaRef[] | undefined;
      if (mediaRefs !== undefined) {
        const parsed = parseMediaRefs(mediaRefs);
        if (!parsed) return 'invalid_media_refs';
        const added = addedMediaIds(parsed, oldRefs);
        if (added.length) {
          const live = await client.query<{ id: string; title: string; role: MediaAsset['role'] }>(
            `SELECT id, title, role FROM files WHERE id = ANY($1::text[]) AND artist_id = $2 AND deleted_at IS NULL
             AND role IN ('image', 'model') AND confirmed_at IS NOT NULL FOR SHARE`, [added, artistId],
          );
          if (live.rowCount !== added.length) return 'invalid_media_refs';
          const base = await client.query<{ html_code: string; css_code: string; generated_code: string }>(
            'SELECT html_code, css_code, generated_code FROM piece_versions WHERE id = $1', [baseVersionId],
          );
          const old = base.rows[0]!;
          const problem = incompatibleMedia(
            { htmlCode: old.html_code, cssCode: old.css_code, generatedCode: old.generated_code }, code,
            live.rows.map(file => ({ fileId: file.id, title: file.title, role: file.role })),
          );
          if (problem) throw new MediaIncompatibleError(problem);
        }
        checkedRefs = parsed;
      }
      code = applyPlacement(code, checkedRefs ?? oldRefs);
      if (invalidVersionField(code)) throw new VersionCodeLimitError();
      let source = provenance;
      if (!source && applyPlacement(code, oldRefs).htmlCode === code.htmlCode) {
        const previous = await client.query<{ html_code: string; css_code: string; generated_code: string; prompt: string | null; vendor: string | null; model: string | null; thumbnail_file_id: string | null }>(
          'SELECT html_code, css_code, generated_code, prompt, vendor, model, thumbnail_file_id FROM piece_versions WHERE id = $1', [baseVersionId],
        );
        const old = previous.rows[0];
        if (old && old.css_code === code.cssCode && old.generated_code === code.generatedCode &&
            (isSettingOnlyChange(stripManagedPlacement(old.html_code), stripManagedPlacement(code.htmlCode)) ||
             writeSetting(stripManagedPlacement(old.html_code), readSetting(code.htmlCode, 'public-creative-prompt'), 'public-creative-prompt') === stripManagedPlacement(code.htmlCode))) {
          if (old.prompt) source = { prompt: old.prompt, vendor: old.vendor ?? '', model: old.model ?? '' };
          await writePieceVersion(client, piece.id, baseVersionId, code, source, old.thumbnail_file_id, checkedRefs);
          return (await readWith(client, artistId, slug))!;
        }
      }
      await writePieceVersion(client, piece.id, baseVersionId, code, source, null, checkedRefs);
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
        `SELECT id, version_number, parent_version_id, deleted_at, created_at, html_code, css_code, generated_code, thumbnail_file_id, prompt, vendor, model, media_refs
         FROM piece_versions WHERE piece_id = $1 AND id = $2 AND deleted_at IS NULL`, [piece.id, versionId],
      );
      if (!old.rows[0] || piece.current_version_id === null) return 'not_found';
      await writePieceVersion(client, piece.id, piece.current_version_id, {
        htmlCode: old.rows[0]!.html_code, cssCode: old.rows[0]!.css_code, generatedCode: old.rows[0]!.generated_code,
      }, old.rows[0]!.prompt ? { prompt: old.rows[0]!.prompt, vendor: old.rows[0]!.vendor ?? '', model: old.rows[0]!.model ?? '' } : undefined,
      old.rows[0]!.thumbnail_file_id ?? null, old.rows[0]!.media_refs ?? []);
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
      if (value === 'invalid_media_refs' || value === 'stale' || value === 'nothing_to_undo' || value === 'current_version' || value === 'not_found' || value === false) await client.query('ROLLBACK');
      else await client.query('COMMIT');
      return value;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
  }
}

export class DuplicatePieceTitleError extends Error {
  constructor(readonly title: string) { super('duplicate_title'); }
}

export function createPostgresEditorStore(databaseUrl: string | Pool | undefined = process.env.DATABASE_URL): PostgresEditorStore {
  if (!databaseUrl) throw new Error('DATABASE_URL is required to create the editor store');
  return new PostgresEditorStore(storePool(databaseUrl));
}
