import assert from 'node:assert/strict';
import test from 'node:test';
import { Pool } from 'pg';
import { AI_LIMITS } from '../src/core/aiRules.js';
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

    await pool.query("INSERT INTO ai_runs (artist_id, kind, status, model) SELECT $1, 'create', 'done', 'm' FROM generate_series(1, $2)", [artistIds[5], 49]);
    const lastArtist = await store.reserve(artistIds[5]!, 'edit', 'm');
    assert.ok(lastArtist.ok, '50th artist run accepted');
    await store.finish(lastArtist.id, 'done');
    assert.deepEqual(await store.reserve(artistIds[5]!, 'create', 'm'), { ok: false, reason: 'daily_limit' }, '51st artist run refused');
    await pool.query("INSERT INTO ai_runs (artist_id, kind, status, model) SELECT $1, 'create', 'not_sent', 'm' FROM generate_series(1, 10)", [artistIds[6]]);
    const notSent = await store.reserve(artistIds[6]!, 'create', 'm');
    assert.ok(notSent.ok, 'not_sent rows do not count toward daily limits');
    if (notSent.ok) await store.finish(notSent.id, 'not_sent');
    assert.equal((await store.remaining(artistIds[6]!)).artist, AI_LIMITS.dailyPerArtist, 'remaining excludes not_sent rows');

    await pool.query("INSERT INTO ai_runs (artist_id, kind, status, model, started_at) VALUES ($1, 'create', 'running', 'm', NOW() - INTERVAL '6 minutes')", [artistIds[7]]);
    const afterStale = await store.reserve(artistIds[7]!, 'edit', 'm');
    assert.ok(afterStale.ok, 'a running row older than five minutes does not block');
    assert.equal((await pool.query("SELECT status FROM ai_runs WHERE artist_id = $1 ORDER BY id LIMIT 1", [artistIds[7]])).rows[0]!.status, 'failed');
    if (afterStale.ok) await store.finish(afterStale.id, 'done', undefined, 8, 4);
    assert.deepEqual(await store.remaining(artistIds[7]!), { artist: AI_LIMITS.dailyPerArtist - 2, app: AI_LIMITS.dailyApp - AI_LIMITS.dailyPerArtist - 3 });

    const counted = Number((await pool.query("SELECT count(*) FROM ai_runs WHERE status <> 'not_sent'")).rows[0]!.count);
    const gap = 199 - counted;
    assert.ok(gap >= 0);
    let left = gap;
    for (const id of artistIds) {
      const used = Number((await pool.query("SELECT count(*) FROM ai_runs WHERE artist_id = $1 AND status <> 'not_sent'", [id])).rows[0]!.count);
      const amount = Math.min(left, AI_LIMITS.dailyPerArtist - used);
      if (amount > 0) await pool.query("INSERT INTO ai_runs (artist_id, kind, status, model) SELECT $1, 'edit', 'done', 'm' FROM generate_series(1, $2::int)", [id, amount]);
      left -= Math.max(0, amount);
    }
    assert.equal(left, 0);
    const extraArtist = (await pool.query("INSERT INTO artists (slug, name) VALUES ('ai-extra', 'Extra') RETURNING id")).rows[0]!.id;
    const lastApp = await store.reserve(extraArtist, 'create', 'm');
    assert.ok(lastApp.ok, '200th app run accepted');
    await store.finish(lastApp.id, 'done');
    assert.deepEqual(await store.reserve(extraArtist, 'create', 'm'), { ok: false, reason: 'app_limit' }, '201st app run refused');
  } finally {
    await pool.end();
    await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
});

test('the app accepts its 200th run and refuses its 201st', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  assert.ok(databaseUrl);
  const schema = `ai_app_cap_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: databaseUrl });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(databaseUrl);
  scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await migrateDatabase(scoped.toString());
    const ids: number[] = [];
    for (let i = 0; i < 5; i++) {
      const row = await pool.query('INSERT INTO artists (slug, name) VALUES ($1, $2) RETURNING id', [`cap-${i}`, `Cap ${i}`]);
      ids.push(row.rows[0]!.id);
      await pool.query("INSERT INTO ai_runs (artist_id, kind, status, model) SELECT $1, 'create', 'done', 'm' FROM generate_series(1, $2::int)", [ids[i], i === 4 ? 39 : 40]);
    }
    const store = new PostgresAiStore(pool);
    const last = await store.reserve(ids[4]!, 'create', 'm');
    assert.ok(last.ok, '200th app run accepted');
    await store.finish(last.id, 'done');
    assert.deepEqual(await store.reserve(ids[4]!, 'create', 'm'), { ok: false, reason: 'app_limit' }, '201st app run refused');
  } finally {
    await pool.end();
    await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
});
