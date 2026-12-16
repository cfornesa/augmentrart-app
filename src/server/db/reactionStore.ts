import { Pool } from 'pg';
import { REACTION_KIND, type ReactionTarget } from '../../core/reactionRules.js';

export type ReactionStore = {
  setLove(artistId: number, target: ReactionTarget, slug: string, loved: boolean): Promise<number | null>;
};

// The public-read queries use p for the target row.
export function loveCountSql(target: ReactionTarget): string {
  const column = target === 'piece' ? 'piece_id' : 'post_id';
  return `(SELECT COUNT(*)::int FROM reactions r JOIN artists liker ON liker.id = r.artist_id
    WHERE r.${column} = p.id AND r.kind = 'love' AND r.deleted_at IS NULL AND liker.deleted_at IS NULL)`;
}

export class PostgresReactionStore implements ReactionStore {
  constructor(private readonly pool: Pool) {}

  async setLove(artistId: number, target: ReactionTarget, slug: string, loved: boolean): Promise<number | null> {
    const table = target === 'piece' ? 'pieces' : 'posts';
    const column = target === 'piece' ? 'piece_id' : 'post_id';
    const status = target === 'piece' ? 'active' : 'published';
    const found = await this.pool.query<{ id: number }>(
      `SELECT p.id FROM ${table} p JOIN artists a ON a.id=p.artist_id
       WHERE p.slug=$1 AND p.status=$2 AND p.deleted_at IS NULL AND a.deleted_at IS NULL
         AND p.current_version_id IS NOT NULL`, [slug, status],
    );
    const id = found.rows[0]?.id;
    if (id === undefined) return null;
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

export function createPostgresReactionStore(databaseUrl = process.env.DATABASE_URL): ReactionStore {
  if (!databaseUrl) throw new Error('DATABASE_URL required');
  return new PostgresReactionStore(new Pool({ connectionString: databaseUrl }));
}
