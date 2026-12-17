import { publicPieceSql } from './publicPiece.js';
import { storePool } from './pool.js';
import { Pool } from 'pg';
import { FEED_PAGE_SIZE, type FeedItem, type FeedOptions, type FeedPage, type FeedSort } from '../../core/feedRules.js';
import { loveCountSql } from './reactionStore.js';

export type FeedStore = { list(options: FeedOptions): Promise<FeedPage> };
type FeedRow = {
  kind: FeedItem['kind']; slug: string; title: string; artist_slug: string; artist_name: string;
  updated_at: string; love_count: number; excerpt: string | null;
};

// All ordering fragments are fixed here. Request values never enter SQL text.
const order: Record<FeedSort, string> = {
  newest: 'updated_at DESC',
  oldest: 'updated_at ASC',
  loved: 'love_count DESC, updated_at DESC',
};

export class PostgresFeedStore implements FeedStore {
  constructor(private readonly pool: Pool) {}

  async list({ show, sort, offset }: FeedOptions): Promise<FeedPage> {
    const result = await this.pool.query<FeedRow>(`
      WITH feed AS (
        SELECT 'piece' AS kind, p.slug, p.title, a.slug AS artist_slug, a.name AS artist_name,
          p.updated_at, ${loveCountSql('piece')} AS love_count, NULL::text AS excerpt
        FROM pieces p JOIN artists a ON a.id=p.artist_id
        JOIN piece_versions v ON v.id=p.current_version_id
        WHERE ${publicPieceSql()}
        UNION ALL
        SELECT 'post' AS kind, p.slug, v.title, a.slug AS artist_slug, a.name AS artist_name,
          p.updated_at, ${loveCountSql('post')} AS love_count,
          array_to_string((regexp_split_to_array(btrim(v.body), '[[:space:]]+'))[1:20], ' ') AS excerpt
        FROM posts p JOIN artists a ON a.id=p.artist_id
        JOIN post_versions v ON v.id=p.current_version_id
        WHERE p.status='published' AND p.deleted_at IS NULL AND a.deleted_at IS NULL
      )
      SELECT kind, slug, title, artist_slug, artist_name,
        to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS updated_at,
        love_count, excerpt
      FROM feed
      WHERE $1='everything' OR ($1='pieces' AND kind='piece') OR ($1='posts' AND kind='post')
      ORDER BY ${order[sort]}, kind COLLATE "C" ASC, slug COLLATE "C" ASC
      LIMIT $2 OFFSET $3
    `, [show, FEED_PAGE_SIZE + 1, offset]);
    const items = result.rows.slice(0, FEED_PAGE_SIZE).map((row): FeedItem => {
      const common = {
        slug: row.slug, title: row.title, artist: { slug: row.artist_slug, name: row.artist_name },
        updatedAt: row.updated_at, loveCount: row.love_count,
      };
      return row.kind === 'piece' ? { ...common, kind: 'piece' } : { ...common, kind: 'post', excerpt: row.excerpt ?? '' };
    });
    return { items, hasMore: result.rows.length > FEED_PAGE_SIZE };
  }
}

export function createPostgresFeedStore(url: string | Pool | undefined = process.env.DATABASE_URL): PostgresFeedStore {
  if (!url) throw new Error('DATABASE_URL required');
  return new PostgresFeedStore(storePool(url));
}
