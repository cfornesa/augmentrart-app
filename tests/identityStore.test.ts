import assert from 'node:assert/strict';
import test from 'node:test';
import { Pool } from 'pg';
import type { ArtistProfile } from '../src/core/artistProfile.js';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresIdentityStore } from '../src/server/db/identityStore.js';

const databaseUrl = process.env.DATABASE_URL;

test('identity store links one artist under concurrent create and preserves seed artists', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  const schema = `identity_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: databaseUrl });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(databaseUrl!);
  scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await migrateDatabase(scoped.toString());
    await pool.query("INSERT INTO artists (slug, name) VALUES ('seed-artist', 'Seed Artist')");
    const store = new PostgresIdentityStore(pool);
    const profile: ArtistProfile = { slug: 'linked-artist', name: 'Linked Artist', bio: '' };
    const results = await Promise.all([
      store.createForClerkUserId('clerk-1', profile), store.createForClerkUserId('clerk-1', profile),
    ]);
    assert.deepEqual(results[0], profile);
    assert.deepEqual(results[1], profile);
    assert.deepEqual(await store.findByClerkUserId('clerk-1'), profile);
    assert.equal(await store.createForClerkUserId('clerk-2', { ...profile, name: 'Other' }), 'slug_taken');
    const seed = await pool.query("SELECT clerk_user_id FROM artists WHERE slug = 'seed-artist'");
    assert.deepEqual(seed.rows, [{ clerk_user_id: null }]);
    assert.equal((await pool.query('SELECT count(*)::int AS count FROM artists')).rows[0].count, 2);
  } finally {
    await pool.end();
    await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
});
