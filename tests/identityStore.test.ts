import assert from 'node:assert/strict';
import test from 'node:test';
import { Pool } from 'pg';
import type { ArtistProfile } from '../src/core/artistProfile.js';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresIdentityStore } from '../src/server/db/identityStore.js';
import { PostgresStore } from '../src/server/db/store.js';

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
    assert.deepEqual(results[0], { ...profile, directoryListed: false, photoUrl: null, photoPublic: false, accent: null, deleted: false });
    assert.deepEqual(results[1], { ...profile, directoryListed: false, photoUrl: null, photoPublic: false, accent: null, deleted: false });
    assert.deepEqual(await store.findByClerkUserId('clerk-1'), { ...profile, directoryListed: false, photoUrl: null, photoPublic: false, accent: null, deleted: false });
    assert.equal(await store.createForClerkUserId('clerk-2', { ...profile, name: 'Other' }), 'slug_taken');
    const seed = await pool.query("SELECT clerk_user_id FROM artists WHERE slug = 'seed-artist'");
    assert.deepEqual(seed.rows, [{ clerk_user_id: null }]);
    assert.equal((await pool.query("SELECT directory_listed FROM artists WHERE slug = 'seed-artist'")).rows[0]!.directory_listed, false);
    await store.refreshPhoto('clerk-1', 'https://img.test/profile.png');
    assert.deepEqual(await store.updateByClerkUserId('clerk-1', { ...profile, directoryListed: true, photoPublic: true, accent: 'coral' }), { ...profile, directoryListed: true, photoUrl: 'https://img.test/profile.png', photoPublic: true, accent: 'coral', deleted: false });
    assert.deepEqual(await store.findByClerkUserId('clerk-1'), { ...profile, directoryListed: true, photoUrl: 'https://img.test/profile.png', photoPublic: true, accent: 'coral', deleted: false });
    await store.refreshPhoto('clerk-1', null);
    assert.equal((await store.findByClerkUserId('clerk-1'))?.photoUrl, null);
    await store.refreshPhoto('clerk-1', 'https://img.test/profile.png');
    assert.deepEqual(await store.updateByClerkUserId('clerk-1', { ...profile, accent: null }), { ...profile, directoryListed: true, photoUrl: 'https://img.test/profile.png', photoPublic: true, accent: null, deleted: false });
    assert.equal((await store.findByClerkUserId('clerk-1'))?.accent, null);
    assert.equal((await pool.query('SELECT count(*)::int AS count FROM artists')).rows[0].count, 2);

    const artist = await pool.query<{ id: number }>("SELECT id FROM artists WHERE slug = 'linked-artist'");
    const piece = await pool.query<{ id: number }>(
      "INSERT INTO pieces (slug, artist_id, title, status) VALUES ('linked-piece', $1, 'Linked piece', 'active') RETURNING id",
      [artist.rows[0]!.id],
    );
    const version = await pool.query<{ id: number }>(
      "INSERT INTO piece_versions (piece_id, version_number, html_code) VALUES ($1, 1, '<p>art</p>') RETURNING id",
      [piece.rows[0]!.id],
    );
    await pool.query('UPDATE pieces SET current_version_id = $1 WHERE id = $2', [version.rows[0]!.id, piece.rows[0]!.id]);
    const publicStore = new PostgresStore(pool);
    assert.ok(await publicStore.getArtistWithPublicPieces('linked-artist'));
    assert.ok(await publicStore.getPublicPieceBySlug('linked-piece'));

    assert.equal(await store.softDeleteByClerkUserId('clerk-1'), true);
    assert.deepEqual(await store.findByClerkUserId('clerk-1'), { ...profile, directoryListed: true, photoUrl: 'https://img.test/profile.png', photoPublic: true, accent: null, deleted: true });
    assert.equal((await pool.query("SELECT count(*)::int AS count FROM artists WHERE clerk_user_id = 'clerk-1'")).rows[0]!.count, 1);
    assert.equal(await store.createForClerkUserId('clerk-2', profile), 'slug_taken');
    assert.equal(await publicStore.getArtistWithPublicPieces('linked-artist'), null);
    assert.equal(await publicStore.getPublicPieceBySlug('linked-piece'), null);
    assert.deepEqual(await publicStore.listPublicPieces(10, 0), { pieces: [], total: 0 });

    await pool.query("UPDATE artists SET deleted_at = NULL WHERE clerk_user_id = 'clerk-1'");
    assert.deepEqual(await store.findByClerkUserId('clerk-1'), { ...profile, directoryListed: true, photoUrl: 'https://img.test/profile.png', photoPublic: true, accent: null, deleted: false });
    assert.ok(await publicStore.getArtistWithPublicPieces('linked-artist'));
    assert.ok(await publicStore.getPublicPieceBySlug('linked-piece'));
    assert.deepEqual((await publicStore.listPublicPieces(10, 0)).pieces.map((item) => item.slug), ['linked-piece']);
  } finally {
    await pool.end();
    await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
});
