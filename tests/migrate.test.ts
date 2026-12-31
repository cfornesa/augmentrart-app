import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { Pool } from 'pg';
import { migrateDatabase } from '../src/server/db/migrate.js';

const execute = promisify(execFile);
const migrations = new URL('../src/server/db/migrations/', import.meta.url);
const databaseUrl = process.env.DATABASE_URL;
const migrationVersions = (await readdir(migrations)).filter(name => /^\d+_.*\.sql$/.test(name)).sort().map(version => ({ version }));
const schemaSql = new URL('../src/server/db/migrations/0001_slice1_schema.sql', import.meta.url);

async function withSchema(run: (url: string, pool: Pool) => Promise<void>): Promise<void> {
  assert.ok(databaseUrl);
  const schema = `migration_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: databaseUrl });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(databaseUrl);
  scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await run(scoped.toString(), pool);
  } finally {
    await pool.end();
    await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
}

async function shape(pool: Pool): Promise<{ tables: string[]; columns: string[]; counts: Record<string, string> }> {
  const tablesResult = await pool.query<{ table_name: string }>(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() AND table_type = 'BASE TABLE' ORDER BY table_name",
  );
  const columnsResult = await pool.query<{ table_name: string; column_name: string; data_type: string }>(
    'SELECT table_name, column_name, data_type FROM information_schema.columns WHERE table_schema = current_schema() ORDER BY table_name, ordinal_position',
  );
  const counts: Record<string, string> = {};
  for (const { table_name } of tablesResult.rows) {
    counts[table_name] = (await pool.query(`SELECT count(*)::text AS count FROM ${table_name}`)).rows[0].count;
  }
  return {
    tables: tablesResult.rows.map(({ table_name }) => table_name),
    columns: columnsResult.rows.map(({ table_name, column_name, data_type }) => `${table_name}.${column_name}:${data_type}`),
    counts,
  };
}

test('fresh database records the schema once and a second run does nothing', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  await withSchema(async (url, pool) => {
    await migrateDatabase(url);
    assert.deepEqual((await pool.query('SELECT version FROM schema_migrations ORDER BY version')).rows, migrationVersions);
    const firstShape = await shape(pool);
    assert.deepEqual(firstShape.tables, ['ai_runs', 'artists', 'file_revisions', 'files', 'photo_drawings', 'piece_additions', 'piece_surfaces', 'piece_versions', 'pieces', 'platform_room_look', 'platform_sky_theme', 'post_versions', 'posts', 'reactions', 'schema_migrations']);
    assert.ok(firstShape.columns.includes('ai_runs.artist_id:integer'));
    assert.ok(firstShape.columns.includes('ai_runs.status:text'));
    assert.ok(firstShape.columns.includes('files.id:text'));
    assert.ok(firstShape.columns.includes('files.object_name:text'));
    assert.ok(firstShape.columns.includes('files.description:text'));
    assert.ok(firstShape.columns.includes('files.revision:integer'));
    assert.ok(firstShape.columns.includes('artists.deleted_at:timestamp with time zone'));
    assert.ok(firstShape.columns.includes('pieces.deleted_at:timestamp with time zone'));
    assert.ok(firstShape.columns.includes('pieces.library:text'));
    assert.ok(firstShape.columns.includes('piece_versions.parent_version_id:integer'));
    assert.ok(firstShape.columns.includes('piece_versions.deleted_at:timestamp with time zone'));
    await migrateDatabase(url);
    assert.deepEqual(await shape(pool), firstShape);
    assert.equal((await pool.query('SELECT count(*)::int AS count FROM schema_migrations')).rows[0].count, migrationVersions.length);
  });
});

test('an old schema with seed rows keeps its shape and counts when recorded', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  await withSchema(async (url, pool) => {
    await pool.query(await readFile(schemaSql, 'utf8'));
    await pool.query("INSERT INTO artists (slug, name) VALUES ('seed-artist', 'Seed Artist')");
    await pool.query("INSERT INTO pieces (slug, artist_id, title, status) VALUES ('seed-piece', 1, 'Seed Piece', 'active')");
    await pool.query("INSERT INTO piece_versions (piece_id, version_number) VALUES (1, 1)");
    await pool.query('UPDATE pieces SET current_version_id = 1 WHERE id = 1');
    await pool.query('CREATE TABLE schema_migrations (version TEXT PRIMARY KEY, applied_at TIMESTAMPTZ DEFAULT NOW())');
    const before = await shape(pool);
    await pool.query("INSERT INTO schema_migrations (version) VALUES ('0001_slice1_schema.sql')");
    await migrateDatabase(url);
    const after = await shape(pool);
    assert.deepEqual((await pool.query<{ column_name: string; is_nullable: string }>(
      `SELECT column_name, is_nullable FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = 'photo_drawings' ORDER BY ordinal_position`,
    )).rows, ['piece_id', 'photo_file_id', 'png', 'revision', 'artist_id', 'saved_at', 'marks', 'base_png', 'base_erase', 'base_hidden', 'background_colour', 'background_opacity', 'base_transform', 'layer_layout']
      .map(column_name => ({ column_name, is_nullable: ['marks','base_png','base_transform','layer_layout'].includes(column_name) ? 'YES' : 'NO' })));
    assert.deepEqual(after.tables, [...before.tables, 'files', 'file_revisions', 'ai_runs', 'photo_drawings', 'piece_additions', 'piece_surfaces', 'posts', 'post_versions', 'reactions', 'platform_room_look', 'platform_sky_theme'].sort());
    assert.deepEqual([...after.columns].sort(), [...before.columns,
      'platform_room_look.id:integer', 'platform_room_look.look:jsonb',
      'platform_sky_theme.id:integer', 'platform_sky_theme.theme:jsonb',
      'artists.clerk_user_id:text',
      'artists.deleted_at:timestamp with time zone',
      'artists.directory_listed:boolean',
      'artists.photo_url:text',
      'artists.accent:text',
      'artists.atmosphere:jsonb',
      'artists.photo_public:boolean',
      'piece_versions.parent_version_id:integer',
      'piece_versions.thumbnail_file_id:text',
      'piece_versions.deleted_at:timestamp with time zone',
      'pieces.deleted_at:timestamp with time zone',
      'pieces.library:text', 'pieces.fork_source_id:integer', 'pieces.fork_source_title:text', 'pieces.fork_source_slug:text',
      'files.id:text', 'files.artist_id:integer', 'files.object_name:text', 'files.role:text',
      'files.content_type:text', 'files.size_bytes:integer', 'files.original_name:text',
      'files.created_at:timestamp with time zone', 'files.deleted_at:timestamp with time zone',
      'files.title:text', 'files.alt_text:text', 'files.confirmed_at:timestamp with time zone',
      'files.description:text', 'files.revision:integer',
      'file_revisions.file_id:text', 'file_revisions.revision:integer', 'file_revisions.object_name:text',
      'file_revisions.content_type:text', 'file_revisions.size_bytes:integer', 'file_revisions.original_name:text',
      'file_revisions.replaced_at:timestamp with time zone',
      'photo_drawings.piece_id:integer', 'photo_drawings.photo_file_id:text', 'photo_drawings.png:bytea',
      'photo_drawings.marks:jsonb', 'photo_drawings.base_png:bytea', 'photo_drawings.base_erase:jsonb',
      'photo_drawings.layer_layout:jsonb', 'photo_drawings.base_hidden:boolean', 'photo_drawings.base_transform:jsonb', 'photo_drawings.background_colour:text', 'photo_drawings.background_opacity:smallint',
      'photo_drawings.revision:integer', 'photo_drawings.artist_id:integer', 'photo_drawings.saved_at:timestamp with time zone',
      'piece_additions.piece_id:integer', 'piece_additions.record:jsonb', 'piece_additions.revision:integer',
      'piece_additions.artist_id:integer', 'piece_additions.saved_at:timestamp with time zone',
      'piece_surfaces.piece_id:integer', 'piece_surfaces.record:jsonb', 'piece_surfaces.png:bytea',
      'piece_surfaces.revision:integer', 'piece_surfaces.artist_id:integer', 'piece_surfaces.saved_at:timestamp with time zone',
      'piece_versions.media_refs:jsonb',
      'ai_runs.id:integer', 'ai_runs.artist_id:integer', 'ai_runs.kind:text', 'ai_runs.status:text', 'ai_runs.error:text',
      'ai_runs.model:text', 'ai_runs.input_tokens:integer', 'ai_runs.output_tokens:integer',
      'ai_runs.prompt:text', 'ai_runs.reference_bytes:bytea', 'ai_runs.reference_type:text',
      'ai_runs.started_at:timestamp with time zone', 'ai_runs.finished_at:timestamp with time zone',
      'posts.id:integer', 'posts.slug:text', 'posts.artist_id:integer', 'posts.status:text',
      'posts.current_version_id:integer', 'posts.created_at:timestamp with time zone',
      'posts.updated_at:timestamp with time zone', 'posts.deleted_at:timestamp with time zone',
      'post_versions.id:integer', 'post_versions.post_id:integer', 'post_versions.version_number:integer',
      'post_versions.title:text', 'post_versions.body:text', 'post_versions.piece_id:integer',
      'post_versions.created_at:timestamp with time zone',
      'reactions.id:integer', 'reactions.artist_id:integer', 'reactions.piece_id:integer',
      'reactions.post_id:integer', 'reactions.kind:text', 'reactions.created_at:timestamp with time zone',
      'reactions.deleted_at:timestamp with time zone',
    ].sort());
    assert.deepEqual((await pool.query<{ data_type: string; is_nullable: string; column_default: string }>(
      `SELECT data_type, is_nullable, column_default FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = 'artists' AND column_name = 'directory_listed'`,
    )).rows, [{ data_type: 'boolean', is_nullable: 'NO', column_default: 'false' }]);
    assert.deepEqual((await pool.query<{ data_type: string; is_nullable: string; column_default: string | null }>(
      `SELECT data_type, is_nullable, column_default FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = 'artists' AND column_name = 'photo_public'`,
    )).rows, [{ data_type: 'boolean', is_nullable: 'NO', column_default: 'false' }]);
    assert.deepEqual((await pool.query<{ data_type: string; is_nullable: string }>(
      `SELECT data_type, is_nullable FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = 'artists' AND column_name = 'photo_url'`,
    )).rows, [{ data_type: 'text', is_nullable: 'YES' }]);
    assert.deepEqual((await pool.query<{ data_type: string; is_nullable: string }>(
      `SELECT data_type, is_nullable FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = 'artists' AND column_name = 'accent'`,
    )).rows, [{ data_type: 'text', is_nullable: 'YES' }]);
    assert.deepEqual((await pool.query<{ data_type: string; is_nullable: string }>(
      `SELECT data_type, is_nullable FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = 'pieces' AND column_name = 'library'`,
    )).rows, [{ data_type: 'text', is_nullable: 'YES' }]);
    assert.equal(after.counts.artists, before.counts.artists);
    assert.equal(after.counts.pieces, before.counts.pieces);
    assert.equal(after.counts.piece_versions, before.counts.piece_versions);
    assert.equal(after.counts.schema_migrations, String(migrationVersions.length));
    assert.deepEqual((await pool.query('SELECT version FROM schema_migrations ORDER BY version')).rows, migrationVersions);
    assert.deepEqual((await pool.query('SELECT clerk_user_id FROM artists')).rows, [{ clerk_user_id: null }]);
  });
});

test('every migration runs twice without the ledger', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  await withSchema(async (_url, pool) => {
    const files = (await readdir(migrations)).filter((name) => /^\d{4}_[a-z0-9_]+\.sql$/.test(name)).sort();
    assert.ok(files.length > 0);
    for (const file of files) {
      const sql = await readFile(new URL(file, migrations), 'utf8');
      await pool.query(sql);
      if (file === '0011_posts.sql') {
        await pool.query('ALTER TABLE posts RENAME CONSTRAINT posts_current_version_id_fkey TO alternate_posts_version_key');
      }
      await pool.query(sql);
      if (file === '0011_posts.sql') {
        const keys = await pool.query("SELECT count(*)::int AS count FROM pg_constraint WHERE conrelid = 'posts'::regclass AND confrelid = 'post_versions'::regclass AND contype = 'f'");
        assert.equal(keys.rows[0].count, 1);
      }
    }
  });
});

test('db:setup twice preserves seed counts', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  await withSchema(async (url, pool) => {
    const setup = () => execute('npm', ['run', 'db:setup'], { env: { ...process.env, DATABASE_URL: url } });
    await setup();
    const first = await shape(pool);
    assert.ok(Number(first.counts.artists) > 0);
    assert.ok(Number(first.counts.pieces) > 0);
    await setup();
    assert.deepEqual(await shape(pool), first);
  });
});

test('a failed second migration rolls back and a rerun completes', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  const directory = await mkdtemp(join(tmpdir(), 'augmentrart-migrations-'));
  try {
    await writeFile(join(directory, '0001_first.sql'), 'CREATE TABLE first_table (id INTEGER);');
    const second = join(directory, '0002_second.sql');
    await writeFile(second, 'CREATE TABLE second_table (id INTEGER); SELECT 1 / 0;');
    await withSchema(async (url, pool) => {
      await assert.rejects(migrateDatabase(url, directory));
      assert.deepEqual((await pool.query('SELECT version FROM schema_migrations ORDER BY version')).rows, [{ version: '0001_first.sql' }]);
      assert.equal((await pool.query("SELECT to_regclass('first_table')::text AS name")).rows[0].name, 'first_table');
      assert.equal((await pool.query("SELECT to_regclass('second_table') AS name")).rows[0].name, null);
      await writeFile(second, 'CREATE TABLE second_table (id INTEGER);');
      await migrateDatabase(url, directory);
      assert.deepEqual((await pool.query('SELECT version FROM schema_migrations ORDER BY version')).rows, [
        { version: '0001_first.sql' }, { version: '0002_second.sql' },
      ]);
      assert.equal((await pool.query("SELECT to_regclass('second_table')::text AS name")).rows[0].name, 'second_table');
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
