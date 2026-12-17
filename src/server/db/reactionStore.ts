import { publicPieceSql } from './publicPiece.js';
import { storePool } from './pool.js';
import { Pool } from 'pg';
import { REACTION_KIND, type ReactionTarget } from '../../core/reactionRules.js';

export type ReactionStore = {
  setLove(artistId: number, target: ReactionTarget, slug: string, loved: boolean): Promise<number | null>;
  readLove(artistId: number, target: ReactionTarget, slug: string): Promise<{ loved: boolean; loveCount: number } | null>;
};

// The public-read queries use p for the target row.
export function loveCountSql(target: ReactionTarget): string {
  const column = target === 'piece' ? 'piece_id' : 'post_id';
  return `(SELECT COUNT(*)::int FROM reactions r JOIN artists liker ON liker.id = r.artist_id
    WHERE r.${column} = p.id AND r.kind = 'love' AND r.deleted_at IS NULL AND liker.deleted_at IS NULL)`;
}

export class PostgresReactionStore implements ReactionStore {
  constructor(private readonly pool: Pool) {}

  private async publicId(target: ReactionTarget, slug: string): Promise<number | null> {
    const table = target === 'piece' ? 'pieces' : 'posts';
    const status = target === 'piece' ? 'active' : 'published';
    const found = await this.pool.query<{ id: number }>(
      `SELECT p.id FROM ${table} p JOIN artists a ON a.id=p.artist_id
       WHERE p.slug=$1 AND ${target === 'piece' ? publicPieceSql('p', 'a', '$2') : 'p.status = $2 AND p.deleted_at IS NULL AND a.deleted_at IS NULL'}
         AND p.current_version_id IS NOT NULL`, [slug, status],
    );
    return found.rows[0]?.id ?? null;
  }

  async readLove(artistId: number, target: ReactionTarget, slug: string): Promise<{ loved: boolean; loveCount: number } | null> {
    const table = target === 'piece' ? 'pieces' : 'posts';
    const column = target === 'piece' ? 'piece_id' : 'post_id';
    const id = await this.publicId(target, slug);
    if (id === null) return null;
    const read = await this.pool.query<{ loved: boolean; loveCount: number }>(
      `SELECT EXISTS (SELECT 1 FROM reactions WHERE artist_id=$2 AND ${column}=p.id AND kind=$3 AND deleted_at IS NULL) AS loved,
         ${loveCountSql(target)} AS "loveCount" FROM ${table} p WHERE p.id=$1`, [id, artistId, REACTION_KIND],
    );
    return read.rows[0]!;
  }

  async setLove(artistId: number, target: ReactionTarget, slug: string, loved: boolean): Promise<number | null> {
    const table = target === 'piece' ? 'pieces' : 'posts';
    const column = target === 'piece' ? 'piece_id' : 'post_id';
    const id = await this.publicId(target, slug);
    if (id === null) return null;
    if (loved) {
      await this.pool.query(`INSERT INTO reactions (artist_id, ${column}, kind) VALUES ($1,$2,$3)
        ON CONFLICT (${column}, artist_id, kind) WHERE ${column} IS NOT NULL
        DO UPDATE SET deleted_at=NULL`, [artistId, id, REACTION_KIND]);
    } else {
      await this.pool.query(`UPDATE reactions SET deleted_at=NOW()
        WHERE artist_id=$1 AND ${column}=$2 AND kind=$3 AND deleted_at IS NULL`, [artistId, id, REACTION_KIND]);
    }
    const count = await this.pool.query<{ count: number }>(
      `SELECT ${loveCountSql(target)} AS count FROM ${table} p WHERE p.id=$1`, [id],
    );
    return count.rows[0]!.count;
  }
}

export function createPostgresReactionStore(databaseUrl: string | Pool | undefined = process.env.DATABASE_URL): ReactionStore {
  if (!databaseUrl) throw new Error('DATABASE_URL required');
  return new PostgresReactionStore(storePool(databaseUrl));
}
