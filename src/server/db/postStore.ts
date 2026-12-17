import { publicPieceSql } from './publicPiece.js';
import { storePool } from './pool.js';
import { Pool, type PoolClient } from 'pg';
import { loveCountSql } from './reactionStore.js';
import { randomUUID } from 'node:crypto';
import type { PostStatus, PostText } from '../../core/postRules.js';

export type Post = { slug: string; title: string; body: string; pieceSlug: string | null; status: PostStatus; versionId: number; artistSlug: string; updatedAt: Date; loveCount?: number };
export type PostStore = {
  list(id: number): Promise<Post[]>;
  read(id: number | null, slug: string): Promise<Post | null>;
  create(id: number, text: PostText): Promise<Post | 'invalid_piece'>;
  change(id: number, slug: string, expected: number, text?: PostText, status?: PostStatus, client?: PoolClient): Promise<Post | 'not_found' | 'stale' | 'invalid_piece'>;
  remove(id: number, slug: string): Promise<boolean>;
};
const select = `SELECT p.slug, v.title, v.body, p.status, v.id AS "versionId", a.slug AS "artistSlug", p.updated_at AS "updatedAt", ${loveCountSql('post')} AS "loveCount",
  CASE WHEN ${publicPieceSql('q', 'a')} THEN q.slug END AS "pieceSlug"
  FROM posts p JOIN post_versions v ON v.id = p.current_version_id
  JOIN artists a ON a.id = p.artist_id LEFT JOIN pieces q ON q.id = v.piece_id`;
export class PostgresPostStore implements PostStore {
  constructor(private pool: Pool) {}
  async list(id: number) {
    return (await this.pool.query<Post>(select + ' WHERE p.artist_id=$1 AND p.deleted_at IS NULL AND a.deleted_at IS NULL ORDER BY p.updated_at DESC, p.slug LIMIT 500', [id])).rows;
  }
  async read(id: number | null, slug: string) {
    return (await this.pool.query<Post>(select + ` WHERE p.slug=$1 AND p.deleted_at IS NULL AND a.deleted_at IS NULL
      AND (($2::int IS NULL AND p.status='published') OR p.artist_id=$2)`, [slug, id])).rows[0] ?? null;
  }
  async create(id: number, text: PostText) {
    const slug = randomUUID();
    const c = await this.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query('INSERT INTO posts(slug,artist_id) VALUES($1,$2)', [slug,id]);
      const result = await this.change(id, slug, 0, text, undefined, c);
      if (typeof result === 'string') { await c.query('ROLLBACK'); if (result === 'invalid_piece') return result; throw new Error(result); }
      await c.query('COMMIT');
      return result;
    } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
  }
  async change(id: number, slug: string, expected: number, text?: PostText, status?: PostStatus, client?: PoolClient): Promise<Post | 'not_found' | 'stale' | 'invalid_piece'> {
    const c = client ?? await this.pool.connect();
    try {
      if (!client) await c.query('BEGIN');
      const p = (await c.query('SELECT id,current_version_id FROM posts WHERE artist_id=$1 AND slug=$2 AND deleted_at IS NULL FOR UPDATE', [id,slug])).rows[0];
      if (!p) { if (!client) await c.query('ROLLBACK'); return 'not_found'; }
      if ((p.current_version_id ?? 0) !== expected) { if (!client) await c.query('ROLLBACK'); return 'stale'; }
      const old = p.current_version_id ? (await c.query('SELECT title,body,piece_id FROM post_versions WHERE id=$1', [p.current_version_id])).rows[0] : null;
      let pieceId = old?.piece_id ?? null;
      if (text) {
        pieceId = null;
        if (text.pieceSlug) {
          const q = await c.query(`SELECT p.id FROM pieces p JOIN artists a ON a.id=p.artist_id WHERE p.slug=$1 AND p.artist_id=$2 AND ${publicPieceSql()} FOR SHARE OF p`, [text.pieceSlug,id]);
          if (!q.rows[0]) { if (!client) await c.query('ROLLBACK'); return 'invalid_piece'; }
          pieceId = q.rows[0].id;
        }
      }
      const n = (await c.query('SELECT COALESCE(MAX(version_number),0)+1 AS n FROM post_versions WHERE post_id=$1', [p.id])).rows[0].n;
      const v = (await c.query('INSERT INTO post_versions(post_id,version_number,title,body,piece_id) VALUES($1,$2,$3,$4,$5) RETURNING id', [p.id,n,text?.title ?? old.title,text?.body ?? old.body,pieceId])).rows[0];
      await c.query('UPDATE posts SET current_version_id=$1,status=COALESCE($2,status),updated_at=NOW() WHERE id=$3', [v.id,status ?? null,p.id]);
      const result = (await c.query<Post>(select + ' WHERE p.id=$1', [p.id])).rows[0]!;
      if (!client) await c.query('COMMIT');
      return result;
    } catch (e) { if (!client) await c.query('ROLLBACK'); throw e; } finally { if (!client) c.release(); }
  }
  async remove(id: number, slug: string) {
    return (await this.pool.query('UPDATE posts SET deleted_at=NOW(),updated_at=NOW() WHERE artist_id=$1 AND slug=$2 AND deleted_at IS NULL RETURNING id', [id,slug])).rowCount === 1;
  }
}
export function createPostgresPostStore(url: string | Pool | undefined = process.env.DATABASE_URL) {
  if (!url) throw new Error('DATABASE_URL required');
  return new PostgresPostStore(storePool(url));
}
