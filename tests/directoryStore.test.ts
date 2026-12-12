import assert from 'node:assert/strict';
import test from 'node:test';
import { Pool } from 'pg';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresDirectoryStore } from '../src/server/db/directoryStore.js';

const databaseUrl = process.env.DATABASE_URL;

test('directory store lists only listed, live artists by name with public fields only', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  const schema = `directory_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: databaseUrl });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(databaseUrl!);
  scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await migrateDatabase(scoped.toString());
    const store = new PostgresDirectoryStore(pool);
    for (const [slug, name] of [['mira-sol', 'Mira Sol'], ['oren-vale', 'Oren Vale'], ['jun-park', 'Jun Park']] as const) {
      await pool.query('INSERT INTO artists (slug, name, bio) VALUES ($1, $2, $3)', [slug, name, `${name} bio`]);
    }
    assert.deepEqual(await store.listListedArtists(), []);

    await pool.query("UPDATE artists SET directory_listed = TRUE WHERE slug IN ('mira-sol', 'oren-vale')");
    await pool.query("UPDATE artists SET directory_listed = TRUE, deleted_at = NOW() WHERE slug = 'jun-park'");
    assert.deepEqual(await store.listListedArtists(), [
      { slug: 'mira-sol', name: 'Mira Sol', bio: 'Mira Sol bio', photoUrl: null },
      { slug: 'oren-vale', name: 'Oren Vale', bio: 'Oren Vale bio', photoUrl: null },
    ]);

    await pool.query("UPDATE artists SET photo_url = 'https://img.test/private.png', photo_public = TRUE WHERE slug = 'mira-sol'");
    const photoListed = await store.listListedArtists();
    assert.equal(photoListed.find((artist) => artist.slug === 'mira-sol')?.photoUrl, 'https://img.test/private.png');
    await pool.query("UPDATE artists SET photo_public = FALSE WHERE slug = 'mira-sol'");
    assert.equal((await store.listListedArtists()).find((artist) => artist.slug === 'mira-sol')?.photoUrl, null);

    await pool.query("UPDATE artists SET directory_listed = FALSE WHERE slug = 'mira-sol'");
    assert.deepEqual(await store.listListedArtists(), [
      { slug: 'oren-vale', name: 'Oren Vale', bio: 'Oren Vale bio', photoUrl: null },
    ]);

    for (let index = 0; index < 205; index++) {
      await pool.query('INSERT INTO artists (slug, name, directory_listed) VALUES ($1, $2, TRUE)', [`listed-${index}`, `Listed ${String(index).padStart(3, '0')}`]);
    }
    const capped = await store.listListedArtists();
    assert.equal(capped.length, 200);
    assert.deepEqual(Object.keys(capped[0]!).sort(), ['bio', 'name', 'photoUrl', 'slug']);
  } finally {
    await pool.end();
    await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
});
