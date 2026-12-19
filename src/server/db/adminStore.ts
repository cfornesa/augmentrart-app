import { roomLook, type RoomLook } from '../../core/roomLook.js';
import { storePool } from './pool.js';
import { Pool } from 'pg';
import type { PieceStatus } from '../../core/piece.js';

export type AdminArtist = { slug: string; name: string; deleted: boolean; directoryListed: boolean; pieceCount: number };
export type AdminPiece = {
  slug: string; title: string; artist: { slug: string; name: string; deleted: boolean };
  status: PieceStatus; deleted: boolean;
};
export type AdminPost = { slug: string; title: string; artist: { slug: string; name: string; deleted: boolean }; status: string; deleted: boolean };
export type AdminStore = {
  getRoomLook(): Promise<RoomLook>;
  saveRoomLook(look: RoomLook): Promise<void>;
  listPosts(): Promise<AdminPost[]>;
  setPostDeleted(slug: string, deleted: boolean): Promise<AdminPost | null>;
  listArtists(): Promise<AdminArtist[]>;
  listPieces(): Promise<AdminPiece[]>;
  setPieceDeleted(slug: string, deleted: boolean): Promise<AdminPiece | null>;
  setArtistDeleted(slug: string, deleted: boolean): Promise<AdminArtist | null>;
};

type ArtistRow = { slug: string; name: string; deleted: boolean; directory_listed: boolean; piece_count: number };
type PieceRow = {
  slug: string; title: string; artist_slug: string; artist_name: string;
  artist_deleted: boolean; status: PieceStatus; deleted: boolean;
};

function artist(row: ArtistRow): AdminArtist {
  return { slug: row.slug, name: row.name, deleted: row.deleted, directoryListed: row.directory_listed, pieceCount: row.piece_count };
}
function piece(row: PieceRow): AdminPiece {
  return {
    slug: row.slug, title: row.title,
    artist: { slug: row.artist_slug, name: row.artist_name, deleted: row.artist_deleted },
    status: row.status, deleted: row.deleted,
  };
}

const PIECE_SELECT = `SELECT p.slug, p.title, a.slug AS artist_slug, a.name AS artist_name,
  (a.deleted_at IS NOT NULL) AS artist_deleted, p.status, (p.deleted_at IS NOT NULL) AS deleted
  FROM pieces p JOIN artists a ON a.id = p.artist_id`;

export class PostgresAdminStore implements AdminStore {
  constructor(private readonly pool: Pool) {}

  async getRoomLook(): Promise<RoomLook> {
    const result = await this.pool.query('SELECT look FROM platform_room_look WHERE id = 1');
    return roomLook(result.rows[0]?.look);
  }

  async saveRoomLook(look: RoomLook): Promise<void> {
    await this.pool.query(`INSERT INTO platform_room_look (id, look) VALUES (1, $1::jsonb)
      ON CONFLICT (id) DO UPDATE SET look = EXCLUDED.look`, [JSON.stringify(roomLook(look))]);
  }

  async listPosts(): Promise<AdminPost[]> {
    const r = await this.pool.query(`SELECT p.slug,v.title,p.status,p.deleted_at IS NOT NULL AS deleted,
      a.slug AS artist_slug,a.name AS artist_name,a.deleted_at IS NOT NULL AS artist_deleted
      FROM posts p JOIN post_versions v ON v.id=p.current_version_id JOIN artists a ON a.id=p.artist_id
      ORDER BY p.updated_at DESC,p.slug LIMIT 500`);
    return r.rows.map(x => ({ slug:x.slug,title:x.title,status:x.status,deleted:x.deleted,
      artist:{ slug:x.artist_slug,name:x.artist_name,deleted:x.artist_deleted } }));
  }
  async setPostDeleted(slug: string, deleted: boolean): Promise<AdminPost | null> {
    const r = await this.pool.query(`UPDATE posts SET deleted_at=CASE WHEN $2 THEN COALESCE(deleted_at,NOW()) ELSE NULL END,
      updated_at=NOW() WHERE slug=$1 RETURNING id`,[slug,deleted]);
    if (!r.rowCount) return null;
    const result = await this.pool.query(`SELECT p.slug,v.title,p.status,p.deleted_at IS NOT NULL AS deleted,
      a.slug AS artist_slug,a.name AS artist_name,a.deleted_at IS NOT NULL AS artist_deleted
      FROM posts p JOIN post_versions v ON v.id=p.current_version_id JOIN artists a ON a.id=p.artist_id WHERE p.slug=$1`,[slug]);
    const x = result.rows[0];
    return x ? { slug:x.slug,title:x.title,status:x.status,deleted:x.deleted,artist:{slug:x.artist_slug,name:x.artist_name,deleted:x.artist_deleted} } : null;
  }

  async listArtists(): Promise<AdminArtist[]> {
    const result = await this.pool.query<ArtistRow>(
      `SELECT a.slug, a.name, (a.deleted_at IS NOT NULL) AS deleted,
        a.directory_listed AS directory_listed,
        COUNT(p.id)::int AS piece_count
       FROM artists a LEFT JOIN pieces p ON p.artist_id = a.id
       GROUP BY a.id
       ORDER BY GREATEST(a.created_at, COALESCE(MAX(p.updated_at), a.created_at)) DESC, a.slug
       LIMIT 500`,
    );
    return result.rows.map(artist);
  }

  async listPieces(): Promise<AdminPiece[]> {
    const result = await this.pool.query<PieceRow>(`${PIECE_SELECT} ORDER BY p.updated_at DESC, p.slug LIMIT 500`);
    return result.rows.map(piece);
  }

  async setPieceDeleted(slug: string, deleted: boolean): Promise<AdminPiece | null> {
    const changed = await this.pool.query<{ id: number }>(
      `UPDATE pieces SET deleted_at = CASE WHEN $2 THEN COALESCE(deleted_at, NOW()) ELSE NULL END,
         updated_at = NOW() WHERE slug = $1 RETURNING id`, [slug, deleted],
    );
    if (!changed.rows[0]) return null;
    const result = await this.pool.query<PieceRow>(`${PIECE_SELECT} WHERE p.id = $1`, [changed.rows[0].id]);
    return result.rows[0] ? piece(result.rows[0]) : null;
  }

  async setArtistDeleted(slug: string, deleted: boolean): Promise<AdminArtist | null> {
    const changed = await this.pool.query<{ id: number }>(
      `UPDATE artists SET deleted_at = CASE WHEN $2 THEN COALESCE(deleted_at, NOW()) ELSE NULL END
       WHERE slug = $1 RETURNING id`, [slug, deleted],
    );
    if (!changed.rows[0]) return null;
    const result = await this.pool.query<ArtistRow>(
      `SELECT a.slug, a.name, (a.deleted_at IS NOT NULL) AS deleted,
        a.directory_listed AS directory_listed,
        COUNT(p.id)::int AS piece_count
       FROM artists a LEFT JOIN pieces p ON p.artist_id = a.id
       WHERE a.id = $1 GROUP BY a.id`, [changed.rows[0].id],
    );
    return result.rows[0] ? artist(result.rows[0]) : null;
  }
}

export function createPostgresAdminStore(databaseUrl: string | Pool | undefined = process.env.DATABASE_URL): PostgresAdminStore {
  if (!databaseUrl) throw new Error('DATABASE_URL is required to create the admin store');
  return new PostgresAdminStore(storePool(databaseUrl));
}
