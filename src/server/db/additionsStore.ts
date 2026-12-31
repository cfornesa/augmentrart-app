import type { Pool, PoolClient } from 'pg';
import { validAdditions, additionFileIds, type AdditionRecord } from '../../core/pieceAdditions.js';
import { publicPieceSql } from './publicPiece.js';
import type { NewFileRecord } from './fileStore.js';

type PieceRow = { id: number; artist_id: number; status: string; current_version_id: number };
async function find(db: Pool | PoolClient, slug: string, lock = false) {
  return (await db.query<PieceRow>(`SELECT p.id, p.artist_id, p.status, p.current_version_id
    FROM pieces p JOIN artists a ON a.id = p.artist_id
    WHERE p.slug = $1 AND p.deleted_at IS NULL AND a.deleted_at IS NULL${lock ? ' FOR UPDATE OF p' : ''}`, [slug])).rows[0];
}
export class PostgresAdditionsStore {
  constructor(private readonly pool: Pool) {}
  async read(slug: string, artist: number | null = null) {
    const row = (await this.pool.query<{ record: AdditionRecord | null; revision: number | null; has_thumbnail: boolean | null }>(
      `SELECT x.record, x.revision, (v.thumbnail_file_id IS NOT NULL) AS has_thumbnail FROM pieces p JOIN artists a ON a.id = p.artist_id
       LEFT JOIN piece_versions v ON v.id = p.current_version_id
       LEFT JOIN piece_additions x ON x.piece_id = p.id WHERE p.slug = $1
       AND p.deleted_at IS NULL AND a.deleted_at IS NULL AND (p.status = 'active' OR p.artist_id = $2)`, [slug, artist])).rows[0];
    return row ? { record: validAdditions(row.record) ? row.record : null, revision: row.revision ?? 0, hasThumbnail: row.has_thumbnail ?? false } : null;
  }
  async pieceFiles(slug: string) {
    const result = await this.pool.query<{id:string; role:'image'|'model'; title:string|null; name:string}>(`
      SELECT f.id, f.role, f.title, f.original_name AS name FROM files f
      JOIN pieces p ON p.artist_id = f.artist_id
      JOIN artists a ON a.id = p.artist_id
      JOIN piece_versions v ON v.id = p.current_version_id
      LEFT JOIN piece_additions x ON x.piece_id = p.id
      WHERE p.slug = $1 AND ${publicPieceSql()} AND f.deleted_at IS NULL
        AND f.confirmed_at IS NOT NULL AND f.role IN ('image','model')
        AND (x.record @> jsonb_build_object('objects', jsonb_build_array(jsonb_build_object('fileId', f.id)))
          OR v.html_code ~ ('/files/' || f.id || '([^0-9a-fA-F]|$)')
          OR v.css_code ~ ('/files/' || f.id || '([^0-9a-fA-F]|$)')
          OR v.generated_code ~ ('/files/' || f.id || '([^0-9a-fA-F]|$)'))
      ORDER BY f.original_name, f.id`, [slug]);
    return result.rows;
  }
  async save(slug: string, artist: number, revision: number, record: AdditionRecord, thumbnail?: NewFileRecord) {
    if (!validAdditions(record)) return 'invalid' as const;
    const c = await this.pool.connect();
    try {
      await c.query('BEGIN');
      const p = await find(c,slug,true);
      if (!p || (p.status !== 'active' && p.artist_id !== artist)) return 'not_found' as const;
      if (p.artist_id !== artist) return 'forbidden' as const;
      const ids = additionFileIds(record);
      if (ids.length) {
        const files = await c.query<{id:string; role:string}>(
          `SELECT f.id, f.role FROM files f JOIN artists a ON a.id = f.artist_id
           WHERE f.id = ANY($1::text[]) AND f.artist_id = $2 AND f.deleted_at IS NULL
             AND a.deleted_at IS NULL AND f.confirmed_at IS NOT NULL AND f.role IN ('image','model')
           FOR SHARE OF f`, [ids, artist]);
        if (files.rows.length !== ids.length || record.objects.some(o => o.fileId && files.rows.find(f => f.id === o.fileId)?.role !== o.kind))
          return 'invalid' as const;
      }
      const old = (await c.query<{ revision: number }>('SELECT revision FROM piece_additions WHERE piece_id = $1',[p.id])).rows[0];
      if ((old?.revision ?? 0) !== revision) return 'stale' as const;
      const version = (await c.query<{ thumbnail_file_id: string | null }>(
        'SELECT thumbnail_file_id FROM piece_versions WHERE id = $1 FOR UPDATE',[p.current_version_id])).rows[0];
      if (version?.thumbnail_file_id && !thumbnail) return 'capture_required' as const;
      await c.query(`INSERT INTO piece_additions (piece_id, record, revision, artist_id) VALUES ($1,$2,$3,$4)
        ON CONFLICT (piece_id) DO UPDATE SET record = EXCLUDED.record, revision = EXCLUDED.revision,
        artist_id = EXCLUDED.artist_id, saved_at = NOW()`,[p.id,JSON.stringify(record),revision+1,artist]);
      let usedThumbnail = false;
      if (version?.thumbnail_file_id && thumbnail && thumbnail.artistId === artist) {
        await c.query(`INSERT INTO files (id, artist_id, object_name, role, content_type, size_bytes, original_name)
          VALUES ($1,$2,$3,$4,$5,$6,$7)`,[thumbnail.id,artist,thumbnail.objectName,thumbnail.role,thumbnail.contentType,thumbnail.sizeBytes,thumbnail.originalName]);
        await c.query('UPDATE piece_versions SET thumbnail_file_id = $1 WHERE id = $2',[thumbnail.id,p.current_version_id]);
        usedThumbnail = true;
      }
      await c.query('COMMIT');
      return { revision: revision+1, usedThumbnail };
    } finally { await c.query('ROLLBACK'); c.release(); }
  }
}
