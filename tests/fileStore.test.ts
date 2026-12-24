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
    assert.deepEqual(((await store.listLibrary(firstArtist.id, {})).files).map((file) => file.id), [own.id]);
    assert.deepEqual(((await store.listLibrary(firstArtist.id, {})).files)[0]!.usedIn, []);
    assert.deepEqual(((await store.listLibrary(secondArtist.id, {})).files).map((file) => file.id), [other.id]);
    assert.deepEqual(await store.findLiveForLiveArtist(own.id), own);
    const piece = await pool.query<{ id: number }>(`INSERT INTO pieces (slug, artist_id, title, status) VALUES ('file-public', $1, 'Public', 'active') RETURNING id`, [firstArtist.id]);
    const version = await pool.query<{ id: number }>(`INSERT INTO piece_versions (piece_id, version_number, html_code) VALUES ($1, 1, $2) RETURNING id`, [piece.rows[0]!.id, `<img src="/files/${own.id}">`]);
    await pool.query('UPDATE pieces SET current_version_id = $1 WHERE id = $2', [version.rows[0]!.id, piece.rows[0]!.id]);
    assert.equal((await store.findForServing(own.id))?.isPublic, true);
    await pool.query("UPDATE pieces SET status = 'draft' WHERE id = $1", [piece.rows[0]!.id]);
    assert.equal((await store.findForServing(own.id))?.isPublic, false);
    await pool.query("UPDATE pieces SET status = 'active' WHERE id = $1", [piece.rows[0]!.id]);
    await pool.query('UPDATE files SET deleted_at = NOW() WHERE id = $1', [own.id]);
    assert.deepEqual((await store.listLibrary(firstArtist.id, {})).files, []);
    assert.equal(await store.findLiveForLiveArtist(own.id), null);
    await pool.query('UPDATE artists SET deleted_at = NOW() WHERE id = $1', [secondArtist.id]);
    assert.equal(await store.findLiveForLiveArtist(other.id), null);
    assert.equal(await store.findForServing(other.id), null);
    await pool.query('UPDATE artists SET deleted_at = NULL WHERE id = $1', [secondArtist.id]);
    assert.deepEqual(await store.findLiveForLiveArtist(other.id), other);
    assert.ok(await store.findForServing(other.id));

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

test('usedIn covers live piece statuses and soft deletion leaves versions unchanged', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  assert.ok(databaseUrl);
  const schema = `file_usage_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: databaseUrl });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(databaseUrl); scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await migrateDatabase(scoped.toString());
    const { rows: [artist] } = await pool.query<{ id: number }>(`INSERT INTO artists (slug, name) VALUES ('usage-artist', 'Usage') RETURNING id`);
    assert.ok(artist);
    const store = new PostgresFileStore(pool);
    const file = await store.insert({ id: 'e'.repeat(32), artistId: artist.id, objectName: `uploads/${artist.id}/${'e'.repeat(32)}.png`, role: 'image', contentType: 'image/png', sizeBytes: 5, originalName: 'usage.png' });
    const expected = [
      ['usage-published', 'Published', 'active', false], ['usage-draft', 'Draft', 'draft', false],
      ['usage-archived', 'Archived', 'archived', false], ['usage-deleted', 'Deleted', 'active', true],
    ] as const;
    const before: unknown[] = [];
    for (const [slug, title, status, deleted] of expected) {
      const { rows: [piece] } = await pool.query<{ id: number }>('INSERT INTO pieces (slug, artist_id, title, status) VALUES ($1,$2,$3,$4) RETURNING id', [slug, artist.id, title, status]);
      assert.ok(piece);
      const { rows: [version] } = await pool.query<{ id: number }>('INSERT INTO piece_versions (piece_id, version_number, html_code) VALUES ($1, 1, $2) RETURNING id', [piece.id, `<img src="/files/${file.id}">`]);
      assert.ok(version);
      await pool.query('UPDATE pieces SET current_version_id = $1, deleted_at = CASE WHEN $2 THEN NOW() ELSE NULL END WHERE id = $3', [version.id, deleted, piece.id]);
      before.push((await pool.query('SELECT * FROM piece_versions WHERE id = $1', [version.id])).rows[0]);
    }
    assert.deepEqual(((await store.listLibrary(artist.id, {})).files)[0]!.usedIn, expected.slice(0, 3).map(([slug, title, status]) => ({ slug, title, status })).sort((left, right) => left.slug.localeCompare(right.slug)));
    assert.equal(await store.softDelete(file.id, artist.id), true);
    assert.equal(await store.findForServing(file.id), null);
    assert.equal(await store.softDelete(file.id, artist.id), false);
    assert.equal(await store.softDelete(file.id, artist.id + 1000), false);
    assert.deepEqual((await pool.query('SELECT * FROM piece_versions ORDER BY id')).rows, before);
    assert.equal((await pool.query('SELECT deleted_at FROM files WHERE id = $1', [file.id])).rowCount, 1);
    const unused = await store.insert({ id: 'f'.repeat(32), artistId: artist.id, objectName: `uploads/${artist.id}/${'f'.repeat(32)}.png`, role: 'image', contentType: 'image/png', sizeBytes: 1, originalName: 'unused.png' });
    assert.deepEqual(((await store.listLibrary(artist.id, {})).files).find((entry) => entry.id === unused.id)?.usedIn, []);
  } finally {
    await pool.end(); await admin.query(`DROP SCHEMA ${schema} CASCADE`); await admin.end();
  }
});

test('details are searchable and replacement plus restore swap content revisions', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  assert.ok(databaseUrl);
  const schema = `file_revision_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: databaseUrl }); await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(databaseUrl); scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await migrateDatabase(scoped.toString());
    const { rows: [artist] } = await pool.query<{ id: number }>("INSERT INTO artists (slug, name) VALUES ('revision-owner', 'Owner') RETURNING id");
    assert.ok(artist);
    const store = new PostgresFileStore(pool);
    const file = await store.insert({ id: 'c'.repeat(32), artistId: artist.id, objectName: 'old-object', role: 'image', contentType: 'image/png', sizeBytes: 3, originalName: 'old.png' });
    assert.ok(await store.updateDetails(file.id, artist.id, 'Renamed', 'needle description', 'Alt text'));
    assert.equal((await store.listLibrary(artist.id, { q: 'needle description' })).total, 1);
    assert.equal(await store.hasDuplicate(artist.id, 'old.png', 3), true);
    const thumbnailPiece = await pool.query<{ id: number }>("INSERT INTO pieces (slug, artist_id, title, status) VALUES ('revision-thumb', $1, 'Thumbnail', 'draft') RETURNING id", [artist.id]);
    await pool.query('INSERT INTO piece_versions (piece_id, version_number, thumbnail_file_id) VALUES ($1, 1, $2)', [thumbnailPiece.rows[0]!.id, file.id]);
    assert.equal(await store.isThumbnail(file.id), true);
    assert.equal(await store.replaceContent(file.id, artist.id, { objectName: 'new-object', contentType: 'image/jpeg', sizeBytes: 4, originalName: 'new.jpg' }), null);
    await pool.query('DELETE FROM piece_versions WHERE thumbnail_file_id = $1', [file.id]);
    const replaced = await store.replaceContent(file.id, artist.id, { objectName: 'new-object', contentType: 'image/jpeg', sizeBytes: 4, originalName: 'new.jpg' });
    assert.equal(replaced?.revision, 2); assert.equal(replaced?.objectName, 'new-object');
    const restored = await store.restorePrevious(file.id, artist.id);
    assert.equal(restored?.revision, 3); assert.equal(restored?.objectName, 'old-object');
    const undone = await store.restorePrevious(file.id, artist.id);
    assert.equal(undone?.revision, 4); assert.equal(undone?.objectName, 'new-object');
    assert.equal((await pool.query('SELECT count(*)::int AS count FROM file_revisions WHERE file_id = $1', [file.id])).rows[0]?.count, 3);
  } finally { await pool.end(); await admin.query(`DROP SCHEMA ${schema} CASCADE`); await admin.end(); }
});

test('library pages, counts, filters and sorts only the owner’s live non-thumbnail files', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  assert.ok(databaseUrl);
  const schema = `library_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: databaseUrl });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(databaseUrl); scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await migrateDatabase(scoped.toString());
    const { rows: [owner, other] } = await pool.query<{ id: number }>("INSERT INTO artists (slug, name) VALUES ('library-owner', 'Owner'), ('library-other', 'Other') RETURNING id");
    assert.ok(owner && other);
    const store = new PostgresFileStore(pool);
    assert.deepEqual(await store.listLibrary(owner.id, {}), { files: [], total: 0 });
    let inserted = 0;
    for (const target of [1, 24, 25, 332, 501]) {
      await pool.query(`INSERT INTO files (id, artist_id, object_name, role, content_type, size_bytes, original_name, title, alt_text, confirmed_at, created_at)
      SELECT md5('library-' || n), $1, 'uploads/library/' || n, 'image', 'image/png', n, 'picture-' || n, 'Title ' || n,
        CASE WHEN n = 501 THEN 'literal %_! needle' ELSE 'alt ' || n END,
        CASE WHEN n % 2 = 0 THEN NOW() ELSE NULL END, '2020-01-01'::timestamptz + n * interval '1 second'
      FROM generate_series($2::integer, $3::integer) n`, [owner.id, inserted + 1, target]);
      let statements = 0;
      const counted = new PostgresFileStore({ query: (...args: Parameters<Pool['query']>) => {
        statements++; return pool.query(...args);
      } } as unknown as Pool);
      const page = await counted.listLibrary(owner.id, {});
      assert.equal(statements, 1);
      assert.equal(page.total, target); assert.equal(page.files.length, Math.min(24, target));
      inserted = target;
    }
    await store.insert({ id: 'b'.repeat(32), artistId: other.id, objectName: 'uploads/other', role: 'audio', contentType: 'audio/mpeg', sizeBytes: 1, originalName: 'other' });
    const first = await store.listLibrary(owner.id, {});
    assert.equal(first.total, 501); assert.equal(first.files.length, 24);
    assert.equal(first.files[0]?.id, (await pool.query<{ id: string }>("SELECT md5('library-501') AS id")).rows[0]?.id);
    const all = [];
    for (let offset = 0; offset < first.total; offset += 24) {
      const page = await store.listLibrary(owner.id, { offset });
      assert.equal(page.total, 501); all.push(...page.files.map(file => file.id));
    }
    assert.equal(new Set(all).size, 501);
    const last = (await store.listLibrary(owner.id, { offset: 500 })).files[0]!;
    const byId = await store.listLibrary(owner.id, { ids: [last.id, 'b'.repeat(32)] });
    assert.deepEqual(byId.files.map(file => file.id), [last.id]);
    assert.deepEqual(await store.listLibrary(owner.id, { offset: 600 }), { files: [], total: 501 });
    assert.equal((await store.listLibrary(owner.id, { kind: 'image', state: 'ready' })).total, 250);
    assert.equal((await store.listLibrary(owner.id, { kind: 'audio' })).total, 0);
    assert.equal((await store.listLibrary(owner.id, { state: 'draft' })).total, 251);
    const search = await store.listLibrary(owner.id, { q: '%_! needle' });
    assert.equal(search.total, 1); assert.equal(search.files[0]?.sizeBytes, 501);
    assert.equal((await store.listLibrary(owner.id, { q: 'picture-500' })).total, 1);
    assert.equal((await store.listLibrary(owner.id, { q: 'Title 500' })).total, 1);
    assert.equal((await store.listLibrary(owner.id, { sort: 'size' })).files[0]?.sizeBytes, 501);
    assert.equal((await store.listLibrary(owner.id, { sort: 'name' })).files[0]?.title, 'Title 1');
    assert.equal((await store.listLibrary(other.id, {})).total, 1);
    await store.updateDetails(first.files[0]!.id, owner.id, 'Title 501', '', 'Confirmed picture');
    const readyPickerFiles = (await store.listLibrary(owner.id, { kind: "image", state: "ready" })).files;
    assert.equal(readyPickerFiles[0]?.id, first.files[0]!.id);
    const { rows: [piece] } = await pool.query<{ id: number }>("INSERT INTO pieces (slug, artist_id, title, status) VALUES ('library-thumb', $1, 'Thumbnail', 'draft') RETURNING id", [owner.id]);
    assert.ok(piece);
    await pool.query('INSERT INTO piece_versions (piece_id, version_number, thumbnail_file_id) VALUES ($1, 1, $2)', [piece.id, first.files[0]!.id]);
    assert.equal((await store.listLibrary(owner.id, {})).total, 500);
  } finally {
    await pool.end(); await admin.query(`DROP SCHEMA ${schema} CASCADE`); await admin.end();
  }
});
