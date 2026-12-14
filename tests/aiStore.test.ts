import assert from 'node:assert/strict';
import test from 'node:test';
import { Pool } from 'pg';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresAiStore } from '../src/server/db/aiStore.js';

const databaseUrl = process.env.DATABASE_URL;

test('AI run store enforces reservations and 24-hour limits in Postgres', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  assert.ok(databaseUrl);
  const schema = `ai_store_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: databaseUrl });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(databaseUrl);
  scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await migrateDatabase(scoped.toString());
    await migrateDatabase(scoped.toString());
    const artistIds: number[] = [];
    for (let i = 0; i < 8; i += 1) {
      const result = await pool.query<{ id: number }>('INSERT INTO artists (slug, name) VALUES ($1, $2) RETURNING id', [`ai-${i}`, `AI ${i}`]);
      artistIds.push(result.rows[0]!.id);
    }
    const store = new PostgresAiStore(pool);

    const parallel = await Promise.all([store.reserve(artistIds[0]!, 'create', 'mistral-small-latest'), store.reserve(artistIds[0]!, 'edit', 'mistral-small-latest')]);
    assert.equal(parallel.filter((entry) => entry.ok).length, 1, 'simultaneous reservations serialize per artist');
    assert.equal(parallel.filter((entry) => !entry.ok && entry.reason === 'artist_in_flight').length, 1);
    const first = parallel.find((entry) => entry.ok);
    assert.ok(first?.ok);
    await store.finish(first.id, 'failed', 'ai_unavailable', 4, 2);

    const inflight = await Promise.all([store.reserve(artistIds[1]!, 'create', 'm'), store.reserve(artistIds[2]!, 'edit', 'm'), store.reserve(artistIds[3]!, 'create', 'm')]);
    assert.equal(inflight.filter((entry) => entry.ok).length, 3);
    assert.deepEqual(await store.reserve(artistIds[4]!, 'create', 'm'), { ok: false, reason: 'app_busy' });
    for (const entry of inflight) if (entry.ok) await store.finish(entry.id, 'not_sent');

    await pool.query("INSERT INTO ai_runs (artist_id, kind, status, model) SELECT $1, 'create', 'done', 'm' FROM generate_series(1, 9)", [artistIds[5]]);
    await pool.query("INSERT INTO ai_runs (artist_id, kind, status, model) VALUES ($1, 'edit', 'failed', 'm')", [artistIds[5]]);
    assert.deepEqual(await store.reserve(artistIds[5]!, 'create', 'm'), { ok: false, reason: 'daily_limit' });
    await pool.query("INSERT INTO ai_runs (artist_id, kind, status, model) SELECT $1, 'create', 'not_sent', 'm' FROM generate_series(1, 10)", [artistIds[6]]);
    const notSent = await store.reserve(artistIds[6]!, 'create', 'm');
    assert.ok(notSent.ok, 'not_sent rows do not count toward daily limits');
    if (notSent.ok) await store.finish(notSent.id, 'not_sent');
    assert.equal((await store.remaining(artistIds[6]!)).artist, 10, 'remaining excludes not_sent rows');

    await pool.query("INSERT INTO ai_runs (artist_id, kind, status, model, started_at) VALUES ($1, 'create', 'running', 'm', NOW() - INTERVAL '6 minutes')", [artistIds[7]]);
    const afterStale = await store.reserve(artistIds[7]!, 'edit', 'm');
    assert.ok(afterStale.ok, 'a running row older than five minutes does not block');
    assert.equal((await pool.query("SELECT status FROM ai_runs WHERE artist_id = $1 ORDER BY id LIMIT 1", [artistIds[7]])).rows[0]!.status, 'failed');
    if (afterStale.ok) await store.finish(afterStale.id, 'done', undefined, 8, 4);
    assert.deepEqual(await store.remaining(artistIds[7]!), { artist: 8, app: 37 });

    await pool.query("INSERT INTO ai_runs (artist_id, kind, status, model) SELECT $1, 'edit', 'done', 'm' FROM generate_series(1, 50)", [artistIds[7]]);
    assert.deepEqual(await store.reserve(artistIds[0]!, 'create', 'm'), { ok: false, reason: 'app_limit' });
  } finally {
    await pool.end();
    await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
});
