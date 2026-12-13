import assert from 'node:assert/strict';
import test from 'node:test';
import { Pool } from 'pg';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresFileStore } from '../src/server/db/fileStore.js';

const databaseUrl = process.env.DATABASE_URL;

test('file store isolates artists and hides deleted files and artists; database checks constrain metadata', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  assert.ok(databaseUrl);
  const schema = `file_store_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: databaseUrl });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(databaseUrl);
  scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await migrateDatabase(scoped.toString());
    const artists = await pool.query<{ id: number }>(
      `INSERT INTO artists (slug, name) VALUES ('file-one', 'File One'), ('file-two', 'File Two') RETURNING id`,
    );
    const [firstArtist, secondArtist] = artists.rows;
    assert.ok(firstArtist && secondArtist);
    const store = new PostgresFileStore(pool);
    const own = await store.insert({
      id: 'a'.repeat(32), artistId: firstArtist.id, objectName: `uploads/${firstArtist.id}/${'a'.repeat(32)}.png`,
      role: 'image', contentType: 'image/png', sizeBytes: 5, originalName: 'first.png',
    });
    const other = await store.insert({
      id: 'b'.repeat(32), artistId: secondArtist.id, objectName: `uploads/${secondArtist.id}/${'b'.repeat(32)}.jpg`,
      role: 'image', contentType: 'image/jpeg', sizeBytes: 6, originalName: 'second.jpg',
    });
    assert.deepEqual((await store.listLiveForArtist(firstArtist.id)).map((file) => file.id), [own.id]);
    assert.deepEqual((await store.listLiveForArtist(secondArtist.id)).map((file) => file.id), [other.id]);
    assert.deepEqual(await store.findLiveForLiveArtist(own.id), own);
    const piece = await pool.query<{ id: number }>(`INSERT INTO pieces (slug, artist_id, title, status) VALUES ('file-public', $1, 'Public', 'active') RETURNING id`, [firstArtist.id]);
    const version = await pool.query<{ id: number }>(`INSERT INTO piece_versions (piece_id, version_number, html_code) VALUES ($1, 1, $2) RETURNING id`, [piece.rows[0]!.id, `<img src="/files/${own.id}">`]);
    await pool.query('UPDATE pieces SET current_version_id = $1 WHERE id = $2', [version.rows[0]!.id, piece.rows[0]!.id]);
    assert.equal((await store.findForServing(own.id))?.isPublic, true);
    await pool.query("UPDATE pieces SET status = 'draft' WHERE id = $1", [piece.rows[0]!.id]);
    assert.equal((await store.findForServing(own.id))?.isPublic, false);
    await pool.query("UPDATE pieces SET status = 'active' WHERE id = $1", [piece.rows[0]!.id]);
    await pool.query('UPDATE files SET deleted_at = NOW() WHERE id = $1', [own.id]);
    assert.deepEqual(await store.listLiveForArtist(firstArtist.id), []);
    assert.equal(await store.findLiveForLiveArtist(own.id), null);
    await pool.query('UPDATE artists SET deleted_at = NOW() WHERE id = $1', [secondArtist.id]);
    assert.equal(await store.findLiveForLiveArtist(other.id), null);

    const base = ['c'.repeat(32), firstArtist.id, `uploads/${firstArtist.id}/${'c'.repeat(32)}.png`, 'image', 'image/png', 1, 'bad'];
    await assert.rejects(pool.query(
      'INSERT INTO files (id, artist_id, object_name, role, content_type, size_bytes, original_name) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [base[0], base[1], base[2], 'video', base[4], base[5], base[6]],
    ));
    await assert.rejects(pool.query(
      'INSERT INTO files (id, artist_id, object_name, role, content_type, size_bytes, original_name) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      ['d'.repeat(32), firstArtist.id, `uploads/${firstArtist.id}/${'d'.repeat(32)}.png`, 'image', 'text/plain', 1, 'bad'],
    ));
    const columns = await pool.query<{ column_name: string }>(
      "SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'files'",
    );
    assert.ok(!columns.rows.some(({ column_name }) => ['bytes', 'file_bytes', 'data'].includes(column_name)));
  } finally {
    await pool.end();
    await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
});
