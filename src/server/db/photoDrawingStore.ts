import type { Pool, PoolClient } from 'pg';
import { defaultBackground, type DrawingData } from '../../core/photoDrawingSession.js';
import { readSetting } from '../../core/pieceRegistry.js';
import { canSaveDrawing, photoFileId } from './photoDrawingRules.js';

type Piece = { id: number; artist_id: number; status: string; html_code: string; artist_deleted: Date | null };
export type DrawingRead = { owner: boolean; canSave: boolean; revision: number; png: Buffer | null; base: Buffer | null } & DrawingData;
export type DrawingSave = DrawingData & { png: Buffer; base: 'keep' | 'none' | Buffer };
export interface PhotoDrawingStore {
  read(slug: string, artist: number | null): Promise<DrawingRead | null>;
  save(slug: string, artist: number, revision: number, drawing: DrawingSave, photoId: string): Promise<'saved' | 'stale' | 'forbidden' | 'not_found'>;
  clear(slug: string, artist: number): Promise<'cleared' | 'forbidden' | 'not_found'>;
}

async function piece(db: Pool | PoolClient, slug: string, lock = false) {
  const result = await db.query<Piece>(`SELECT p.id, p.artist_id, p.status, v.html_code, a.deleted_at AS artist_deleted
    FROM pieces p JOIN artists a ON a.id = p.artist_id JOIN piece_versions v ON v.id = p.current_version_id
    WHERE p.slug = $1 AND p.deleted_at IS NULL${lock ? ' FOR UPDATE OF p' : ''}`, [slug]);
  const p = result.rows[0];
  return p && !p.artist_deleted && readSetting(p.html_code, 'piece-type') === 'photo' ? p : null;
}
function visible(p: Piece, artist: number | null) { return p.status === 'active' || p.artist_id === artist; }
export class PostgresPhotoDrawingStore implements PhotoDrawingStore {
  constructor(private readonly pool: Pool) {}
  async read(slug: string, artist: number | null): Promise<DrawingRead | null> {
    // Use one snapshot for the current version and its layer.
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
      const p = await piece(client, slug);
      if (!p || !visible(p, artist)) return null;
      const result = await client.query<{ photo_file_id: string; png: Buffer; revision: number; marks: DrawingData['marks'] | null; base_png: Buffer | null; base_erase: DrawingData['baseErase']; base_hidden: boolean; base_transform: DrawingData['baseTransform'] | null; background_colour: string; background_opacity: number; layer_layout: Pick<DrawingData, 'folders' | 'layerOrder' | 'baseFolderId' | 'baseOpacity' | 'rootOrder' | 'baseRemoved'> | null }>(
        'SELECT photo_file_id, png, revision, marks, base_png, base_erase, base_hidden, base_transform, background_colour, background_opacity, layer_layout FROM photo_drawings WHERE piece_id = $1 AND photo_file_id = $2', [p.id, photoFileId(p.html_code)]);
      const layer = result.rows[0];
      return { owner: p.artist_id === artist, canSave: canSaveDrawing(readSetting(p.html_code, 'drawing'),
        artist !== null, p.artist_id === artist, p.status === 'active'), revision: layer?.revision ?? 0,
        ...layer?.layer_layout, baseTransform: layer?.base_transform ?? undefined, marks: layer?.marks ?? [], baseErase: layer?.base_erase ?? [], baseHidden: layer?.base_hidden ?? false,
        background: layer ? { colour: layer.background_colour, opacity: layer.background_opacity } : defaultBackground,
        base: layer ? (layer.marks === null ? (layer.png.length ? layer.png : null) : layer.base_png) : null,
        png: layer?.photo_file_id === photoFileId(p.html_code) ? (layer.png.length ? layer.png : null) : null };
    } finally { await client.query('ROLLBACK'); client.release(); }
  }
  async save(slug: string, artist: number, revision: number, drawing: DrawingSave, photoId: string) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const p = await piece(client, slug, true);
      if (!p || !visible(p, artist)) return 'not_found' as const;
      const file = photoFileId(p.html_code);
      if (p.artist_id !== artist || !file || !canSaveDrawing(readSetting(p.html_code, 'drawing'), true, p.artist_id === artist, p.status === 'active')) return 'forbidden' as const;
      if (photoId !== file) return 'stale' as const;
      const old = await client.query<{ revision: number }>('SELECT revision FROM photo_drawings WHERE piece_id = $1 AND photo_file_id = $2', [p.id, file]);
      const current = old.rows[0]?.revision ?? 0;
      if (revision !== current) return 'stale' as const;
      const base = drawing.base === 'keep' ? null : drawing.base === 'none' ? null : drawing.base;
      await client.query(`INSERT INTO photo_drawings (piece_id, photo_file_id, png, revision, artist_id,
        marks, base_png, base_erase, base_hidden, background_colour, background_opacity, base_transform, layer_layout)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$13,$14) ON CONFLICT (piece_id, photo_file_id) DO UPDATE SET
        png = EXCLUDED.png, revision = EXCLUDED.revision, artist_id = EXCLUDED.artist_id, saved_at = NOW(),
        marks = EXCLUDED.marks, base_png = CASE WHEN $12 THEN
          CASE WHEN photo_drawings.marks IS NULL THEN NULLIF(photo_drawings.png, ''::bytea) ELSE photo_drawings.base_png END
          ELSE EXCLUDED.base_png END,
        base_erase = EXCLUDED.base_erase, base_hidden = EXCLUDED.base_hidden, base_transform = EXCLUDED.base_transform,
        background_colour = EXCLUDED.background_colour, background_opacity = EXCLUDED.background_opacity, layer_layout = EXCLUDED.layer_layout`,
      [p.id, file, drawing.png, current + 1, artist, JSON.stringify(drawing.marks), base,
        JSON.stringify(drawing.baseErase), drawing.baseHidden, drawing.background.colour, drawing.background.opacity, drawing.base === 'keep', drawing.baseTransform ? JSON.stringify(drawing.baseTransform) : null,
        JSON.stringify({ baseRemoved: drawing.baseRemoved, folders: drawing.folders, layerOrder: drawing.layerOrder, baseFolderId: drawing.baseFolderId, baseOpacity: drawing.baseOpacity, rootOrder: drawing.rootOrder })]);
      await client.query('COMMIT');
      return 'saved' as const;
    } finally { await client.query('ROLLBACK'); client.release(); }
  }
  async clear(slug: string, artist: number) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const p = await piece(client, slug, true);
      if (!p || !visible(p, artist)) return 'not_found' as const;
      if (p.artist_id !== artist) return 'forbidden' as const;
      const file = photoFileId(p.html_code);
      if (!file) return 'not_found' as const;
      await client.query(`INSERT INTO photo_drawings (piece_id, photo_file_id, png, revision, artist_id)
        VALUES ($1,$2,$3,1,$4) ON CONFLICT (piece_id, photo_file_id) DO UPDATE SET
        png = EXCLUDED.png, revision = photo_drawings.revision + 1, artist_id = EXCLUDED.artist_id, saved_at = NOW(),
        marks = '[]'::jsonb, base_png = NULL, base_erase = '[]'::jsonb, base_hidden = false, base_transform = NULL, layer_layout = NULL,
        background_colour = '#ffffff', background_opacity = 100`,
      [p.id, file, Buffer.alloc(0), artist]);
      await client.query('COMMIT');
      return 'cleared' as const;
    } finally { await client.query('ROLLBACK'); client.release(); }
  }
}
