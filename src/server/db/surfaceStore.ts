import type { Pool, PoolClient } from 'pg';
import { validSurface, type SurfaceRecord, type PublicSurface } from '../../core/pieceSurface.js';
import type { NewFileRecord } from './fileStore.js';
import { readSetting } from '../../core/pieceRegistry.js';
import { pieceKind } from '../../core/pieceKind.js';

type Piece = { id: number; artist_id: number; status: string; current_version_id: number; html_code: string; generated_code: string };
async function find(db: Pool | PoolClient, slug: string, lock = false) {
  return (await db.query<Piece>(`SELECT p.id,p.artist_id,p.status,p.current_version_id,v.html_code,v.generated_code
    FROM pieces p JOIN artists a ON a.id=p.artist_id JOIN piece_versions v ON v.id=p.current_version_id
    WHERE p.slug=$1 AND p.deleted_at IS NULL AND a.deleted_at IS NULL${lock ? ' FOR UPDATE OF p' : ''}`,[slug])).rows[0];
}
export class PostgresSurfaceStore {
  constructor(private readonly pool: Pool) {}
  async read(slug: string, artist: number | null = null) {
    const row = (await this.pool.query<{record: SurfaceRecord | null; png: Buffer | null; revision: number | null; html_code:string; generated_code:string}>(
      `SELECT s.record,s.png,s.revision,v.html_code,v.generated_code FROM pieces p JOIN artists a ON a.id=p.artist_id JOIN piece_versions v ON v.id=p.current_version_id
       LEFT JOIN piece_surfaces s ON s.piece_id=p.id WHERE p.slug=$1 AND p.deleted_at IS NULL
       AND a.deleted_at IS NULL AND (p.status='active' OR p.artist_id=$2)`,[slug,artist])).rows[0];
    if (!row) return null;
    const surface: PublicSurface | null = readSetting(row.html_code,'piece-type') !== 'photo' && pieceKind({htmlCode:row.html_code,generatedCode:row.generated_code}) === '2d' && validSurface(row.record) && row.png ? {record:row.record,png:row.png.toString('base64')} : null;
    return {surface, revision:row.revision ?? 0};
  }
  async save(slug: string, artist: number, revision: number, record: SurfaceRecord, png: Buffer, thumbnail?: NewFileRecord) {
    if (!validSurface(record)) return 'invalid' as const;
    const c = await this.pool.connect();
    try {
      await c.query('BEGIN');
      const p = await find(c,slug,true);
      if (!p || (p.status !== 'active' && p.artist_id !== artist)) return 'not_found' as const;
      if (p.artist_id !== artist || readSetting(p.html_code,'piece-type') === 'photo' || pieceKind({htmlCode:p.html_code,generatedCode:p.generated_code}) !== '2d') return 'forbidden' as const;
      const old = (await c.query<{revision:number}>('SELECT revision FROM piece_surfaces WHERE piece_id=$1',[p.id])).rows[0];
      if ((old?.revision ?? 0) !== revision) return 'stale' as const;
      const version = (await c.query<{thumbnail_file_id:string|null}>('SELECT thumbnail_file_id FROM piece_versions WHERE id=$1 FOR UPDATE',[p.current_version_id])).rows[0];
      if (version?.thumbnail_file_id && !thumbnail) return 'capture_required' as const;
      await c.query(`INSERT INTO piece_surfaces(piece_id,record,png,revision,artist_id) VALUES($1,$2,$3,$4,$5)
        ON CONFLICT(piece_id) DO UPDATE SET record=EXCLUDED.record,png=EXCLUDED.png,revision=EXCLUDED.revision,
        artist_id=EXCLUDED.artist_id,saved_at=NOW()`,[p.id,JSON.stringify(record),png,revision+1,artist]);
      let usedThumbnail = false;
      if (thumbnail?.artistId === artist) {
        await c.query(`INSERT INTO files(id,artist_id,object_name,role,content_type,size_bytes,original_name) VALUES($1,$2,$3,$4,$5,$6,$7)`,
          [thumbnail.id,artist,thumbnail.objectName,thumbnail.role,thumbnail.contentType,thumbnail.sizeBytes,thumbnail.originalName]);
        await c.query('UPDATE piece_versions SET thumbnail_file_id=$1 WHERE id=$2',[thumbnail.id,p.current_version_id]);
        usedThumbnail = true;
      }
      await c.query('COMMIT');
      return {revision:revision+1,usedThumbnail};
    } finally { await c.query('ROLLBACK'); c.release(); }
  }
  async clear(slug: string, artist: number) {
    const c = await this.pool.connect();
    try {
      await c.query('BEGIN');
      const p = await find(c,slug,true);
      if (!p || (p.status !== 'active' && p.artist_id !== artist)) return 'not_found' as const;
      if (p.artist_id !== artist) return 'forbidden' as const;
      await c.query('DELETE FROM piece_surfaces WHERE piece_id=$1',[p.id]);
      await c.query('COMMIT'); return 'cleared' as const;
    } finally { await c.query('ROLLBACK'); c.release(); }
  }
}
