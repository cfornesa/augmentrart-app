import { Pool } from 'pg';
import { publicPieceSql } from './publicPiece.js';
import type { NewFileRecord } from './fileStore.js';
import type { PublicSurface, SurfaceRecord } from '../../core/pieceSurface.js';
import type { AdditionRecord } from '../../core/pieceAdditions.js';
import type { VersionCode } from '../../core/versionRules.js';

export type ThumbnailCandidate = VersionCode & { versionId: number; artistId: number; title: string; slug: string; additions: AdditionRecord | null; surface: PublicSurface | null };
export class PostgresThumbnailStore {
  constructor(private readonly pool: Pool) {}

  async nextPublished(after: number): Promise<ThumbnailCandidate | null> {
    const result = await this.pool.query<Omit<ThumbnailCandidate, 'surface'> & {surfaceRecord:SurfaceRecord|null; surfacePng:Buffer|null}>(
      `SELECT v.id AS "versionId", p.artist_id AS "artistId", p.title, p.slug,
       s.record AS "surfaceRecord", s.png AS "surfacePng", x.record AS additions, v.html_code AS "htmlCode", v.css_code AS "cssCode", v.generated_code AS "generatedCode"
       FROM pieces p JOIN artists a ON a.id = p.artist_id JOIN piece_versions v ON v.id = p.current_version_id
       LEFT JOIN piece_additions x ON x.piece_id = p.id LEFT JOIN piece_surfaces s ON s.piece_id=p.id
       WHERE ${publicPieceSql()} AND v.thumbnail_file_id IS NULL AND v.id > $1 ORDER BY v.id LIMIT 1`, [after]);
    const row = result.rows[0];
    if (!row) return null;
    const {surfaceRecord,surfacePng,...candidate}=row;
    return {...candidate,surface:surfaceRecord && surfacePng ? {record:surfaceRecord,png:surfacePng.toString('base64')} : null};
  }

  async save(versionId: number, file: NewFileRecord, admin: boolean): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const locked = await client.query<{ artist_id: number; thumbnail_file_id: string | null }>(
        `SELECT p.artist_id, v.thumbnail_file_id FROM piece_versions v JOIN pieces p ON p.id = v.piece_id
         JOIN artists a ON a.id = p.artist_id WHERE v.id = $1 AND v.deleted_at IS NULL AND p.deleted_at IS NULL AND a.deleted_at IS NULL
         AND ($2::boolean = false OR (p.status = 'active' AND p.current_version_id = v.id)) FOR UPDATE OF v`, [versionId, admin]);
      const row = locked.rows[0];
      if (!row || row.artist_id !== file.artistId || row.thumbnail_file_id) {
        await client.query('ROLLBACK'); return false;
      }
      await client.query(
        `INSERT INTO files (id, artist_id, object_name, role, content_type, size_bytes, original_name)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [file.id, file.artistId, file.objectName, file.role, file.contentType, file.sizeBytes, file.originalName]);
      await client.query('UPDATE piece_versions SET thumbnail_file_id = $1 WHERE id = $2', [file.id, versionId]);
      await client.query('COMMIT'); return true;
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  }

  async reference(versionId: number, artistId: number): Promise<string | null> {
    const r = await this.pool.query<{ thumbnail_file_id: string | null }>(
      `SELECT v.thumbnail_file_id FROM piece_versions v JOIN pieces p ON p.id = v.piece_id
       WHERE v.id = $1 AND p.artist_id = $2 AND p.deleted_at IS NULL`, [versionId, artistId]);
    return r.rows[0]?.thumbnail_file_id ?? null;
  }

  async owner(versionId: number, publishedOnly: boolean): Promise<number | null> {
    const r = await this.pool.query<{ artist_id: number }>(
      `SELECT p.artist_id FROM piece_versions v JOIN pieces p ON p.id = v.piece_id
       JOIN artists a ON a.id = p.artist_id WHERE v.id = $1 AND v.deleted_at IS NULL AND p.deleted_at IS NULL AND a.deleted_at IS NULL
       AND ($2::boolean = false OR (p.status = 'active' AND p.current_version_id = v.id))`, [versionId, publishedOnly]);
    return r.rows[0]?.artist_id ?? null;
  }
}
