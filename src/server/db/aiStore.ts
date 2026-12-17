import { storePool } from './pool.js';
import { Pool } from 'pg';
import { AI_LIMITS } from '../../core/aiRules.js';

export type AiRunKind = 'create' | 'edit';
export type AiRunStatus = 'done' | 'failed' | 'not_sent';
export type Reservation = { ok: true; id: number } | { ok: false; reason: 'artist_in_flight' | 'app_busy' | 'daily_limit' | 'app_limit' };
export type AiStore = {
  reserve(artistId: number, kind: AiRunKind, model: string): Promise<Reservation>;
  finish(id: number, status: AiRunStatus, error?: string, inputTokens?: number | null, outputTokens?: number | null): Promise<void>;
  remaining(artistId: number): Promise<{ artist: number; app: number }>;
};

export class PostgresAiStore implements AiStore {
  constructor(private readonly pool: Pool) {}

  async reserve(artistId: number, kind: AiRunKind, model: string): Promise<Reservation> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT pg_advisory_xact_lock(hashtext('augmentrart ai run reservation'))");
      await client.query(
        "UPDATE ai_runs SET status = 'failed', error = 'ai_timeout', finished_at = NOW() WHERE status = 'running' AND started_at < NOW() - ($1 * INTERVAL '1 millisecond')",
        [AI_LIMITS.staleRunMs],
      );
      const counts = await client.query<{ artist_flight: number; app_flight: number; artist_day: number; app_day: number }>(`
        SELECT
          count(*) FILTER (WHERE artist_id = $1 AND status = 'running')::int AS artist_flight,
          count(*) FILTER (WHERE status = 'running')::int AS app_flight,
          count(*) FILTER (WHERE artist_id = $1 AND status <> 'not_sent')::int AS artist_day,
          count(*) FILTER (WHERE status <> 'not_sent')::int AS app_day
        FROM ai_runs WHERE started_at > NOW() - INTERVAL '24 hours'
      `, [artistId]);
      const c = counts.rows[0];
      let denied: Reservation | undefined;
      if (c.artist_flight >= AI_LIMITS.inFlightPerArtist) denied = { ok: false, reason: 'artist_in_flight' };
      else if (c.app_flight >= AI_LIMITS.inFlightApp) denied = { ok: false, reason: 'app_busy' };
      else if (c.artist_day >= AI_LIMITS.dailyPerArtist) denied = { ok: false, reason: 'daily_limit' };
      else if (c.app_day >= AI_LIMITS.dailyApp) denied = { ok: false, reason: 'app_limit' };
      if (denied) {
        await client.query('ROLLBACK');
        return denied;
      }
      const inserted = await client.query<{ id: number }>(
        "INSERT INTO ai_runs (artist_id, kind, status, model) VALUES ($1, $2, 'running', $3) RETURNING id",
        [artistId, kind, model],
      );
      await client.query('COMMIT');
      return { ok: true, id: inserted.rows[0].id };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async finish(id: number, status: AiRunStatus, error?: string, inputTokens: number | null = null, outputTokens: number | null = null): Promise<void> {
    await this.pool.query(
      'UPDATE ai_runs SET status = $2, error = $3, input_tokens = $4, output_tokens = $5, finished_at = NOW() WHERE id = $1',
      [id, status, error ?? null, inputTokens, outputTokens],
    );
  }

  async remaining(artistId: number): Promise<{ artist: number; app: number }> {
    const result = await this.pool.query<{ artist: number; app: number }>(`SELECT
      GREATEST(0, $2 - count(*) FILTER (WHERE artist_id = $1 AND status <> 'not_sent'))::int AS artist,
      GREATEST(0, $3 - count(*) FILTER (WHERE status <> 'not_sent'))::int AS app
      FROM ai_runs WHERE started_at > NOW() - INTERVAL '24 hours'`, [artistId, AI_LIMITS.dailyPerArtist, AI_LIMITS.dailyApp]);
    return result.rows[0];
  }
}

export function createPostgresAiStore(databaseUrl: string | Pool | undefined = process.env.DATABASE_URL): PostgresAiStore {
  if (!databaseUrl) throw new Error('DATABASE_URL is required to create the AI store');
  return new PostgresAiStore(storePool(databaseUrl));
}
