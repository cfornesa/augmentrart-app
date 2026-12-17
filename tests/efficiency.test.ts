import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { Pool } from 'pg';
import { inspectUploadBytes } from '../src/core/uploadRules.js';
import { applyAiEdit } from '../src/core/aiEdit.js';
import { PostgresFeedStore } from '../src/server/db/feedStore.js';
import { PostgresStore } from '../src/server/db/store.js';
import { PostgresEditorStore } from '../src/server/db/editorStore.js';
import { migrateDatabase } from '../src/server/db/migrate.js';

function timed(bound: number, run: () => void) {
  const start = performance.now();
  run();
  assert.ok(performance.now() - start < bound, `Exceeded ${bound}ms`);
}

// 10k model entries exercise the full parse and validation loop. 2s leaves room for slow CI.
test('upload parsing timing', () => {
  const bytes = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, buffers: Array.from({ length: 10000 }, () => ({ uri: 'data:AA==' })) }));
  timed(2000, () => assert.ok('file' in inspectUploadBytes(bytes)));
});

// 10k lines and a missing final match exercise the whitespace fallback. 2s catches quadratic scans.
test('AI edit matching timing', () => {
  const code = { htmlCode: Array.from({ length: 10000 }, (_, i) => '  line ' + i).join('\n'), cssCode: '', generatedCode: '' };
  timed(2000, () => assert.equal(applyAiEdit(code, 'html', [{ field: 'htmlCode', find: 'absent\nmissing', replace: 'x' }]).ok, false));
});

const url = process.env.DATABASE_URL;
async function fixture(run: (pool: Pool, artistId: number) => Promise<void>) {
  const root = new Pool({ connectionString: url });
  const schema = 'efficiency_' + process.pid + '_' + Math.random().toString(36).slice(2);
  await root.query('CREATE SCHEMA ' + schema);
  const scoped = new URL(url!); scoped.searchParams.set('options', '-c search_path=' + schema);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await migrateDatabase(scoped.toString());
    const artist = (await pool.query("INSERT INTO artists(slug,name) VALUES ('author','Author') RETURNING id")).rows[0].id;
    await pool.query("INSERT INTO pieces(slug,artist_id,title,status) SELECT 'piece-'||n,$1,'Piece '||n,'active' FROM generate_series(1,1000)n", [artist]);
    await pool.query("INSERT INTO piece_versions(piece_id,version_number,html_code) SELECT id,1,repeat('x',4096) FROM pieces");
    await pool.query('UPDATE pieces p SET current_version_id=v.id FROM piece_versions v WHERE v.piece_id=p.id');
    await run(pool, artist);
  } finally {
    await pool.end();
    await root.query('DROP SCHEMA ' + schema + ' CASCADE');
    await root.end();
  }
}

test('feed reads timing', { skip: !url }, async () => fixture(async (pool) => {
  // Three sorts over 1,000 rows, 5s permits slow CI while catching runaway work.
  const start = performance.now();
  for (const sort of ['newest', 'oldest', 'loved'] as const) {
    assert.equal((await new PostgresFeedStore(pool).list({ show: 'everything', sort, offset: 0 })).items.length, 24);
  }
  assert.ok(performance.now() - start < 5000);
}));

test('gallery, artist and feed page edges preserve order', { skip: !url }, async () => fixture(async (pool) => {
  const store = new PostgresStore(pool);
  const full = await store.listPublicPieces(1000, 0);
  const first = await store.getArtistWithPublicPieces('author', 24, 0);
  const second = await store.getArtistWithPublicPieces('author', 24, 24);
  assert.ok(first?.hasMore && second?.hasMore);
  assert.deepEqual([...first.pieces, ...second.pieces].map(p => p.slug), full.pieces.slice(0, 48).map(p => p.slug));
  const feed = new PostgresFeedStore(pool);
  for (const sort of ['newest', 'oldest', 'loved'] as const) {
    const a = await feed.list({ show: 'everything', sort, offset: 0 });
    const b = await feed.list({ show: 'everything', sort, offset: 24 });
    const c = await feed.list({ show: 'everything', sort, offset: 48 });
    assert.equal(new Set([...a.items, ...b.items].map(p => p.slug)).size, 48);
    assert.deepEqual(b.items.map(p => p.slug), (await feed.list({ show: 'everything', sort, offset: 24 })).items.map(p => p.slug));
    assert.notEqual(c.items[0]?.slug, b.items[23]?.slug);
  }
}));

test('editor read carries code only for current version', { skip: !url }, async () => fixture(async (pool, artist) => {
  const piece = (await pool.query("SELECT id,slug FROM pieces ORDER BY id LIMIT 1")).rows[0];
  await pool.query("INSERT INTO piece_versions(piece_id,version_number,html_code) SELECT $1,n,repeat('x',4096) FROM generate_series(2,101)n", [piece.id]);
  const view = await new PostgresEditorStore(pool).read(artist, piece.slug);
  assert.ok(view);
  assert.equal(view.versions.length, 101);
  assert.equal(view.version.htmlCode.length, 4096);
  assert.ok(view.versions.every(v => !('htmlCode' in v) && !('cssCode' in v) && !('generatedCode' in v)));
}));
