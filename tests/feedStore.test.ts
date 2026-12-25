import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import test, { before, after } from 'node:test';
import { Pool } from 'pg';
import { compareFeedItems, feedOptions, FEED_SHOW, FEED_SORT, type FeedItem } from '../src/core/feedRules.js';
import { PostgresFeedStore } from '../src/server/db/feedStore.js';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { createApp } from '../src/server/app.js';
import type { Store } from '../src/server/db/store.js';

const url = process.env.DATABASE_URL;
const schema = 'feed_test_' + process.pid + '_' + Date.now();
let root: Pool;
let pool: Pool;
let feed: PostgresFeedStore;

before(async () => {
  if (!url) return;
  root = new Pool({ connectionString: url });
  await root.query('CREATE SCHEMA ' + schema);
  const scoped = new URL(url);
  scoped.searchParams.set('options', '-c search_path=' + schema);
  pool = new Pool({ connectionString: scoped.toString() });
  await migrateDatabase(scoped.toString());
  feed = new PostgresFeedStore(pool);
  await pool.query("INSERT INTO artists(slug,name) VALUES ('author','Author'),('liker','Liker'),('gone','Gone')");
  await pool.query('UPDATE artists SET deleted_at=NOW() WHERE id=3');
  await pool.query(`INSERT INTO pieces(slug,artist_id,title,status,updated_at)
    SELECT 'piece-' || lpad(n::text,2,'0'),1,'Piece ' || n,'active',
      '2026-01-01T00:00:00Z'::timestamptz + (n % 3) * interval '1 microsecond'
    FROM generate_series(1,26) n`);
  await pool.query(`INSERT INTO pieces(slug,artist_id,title,status,deleted_at)
    VALUES ('draft',1,'Draft','draft',NULL),('archived',1,'Archived','archived',NULL),
    ('deleted',1,'Deleted','active',NOW()),('gone-artist',3,'Gone','active',NULL),
    ('no-version',1,'No version','active',NULL)`);
  await pool.query("INSERT INTO piece_versions(piece_id,version_number,html_code) SELECT id,1,'secret code' FROM pieces WHERE slug <> 'no-version'");
  await pool.query("UPDATE pieces p SET current_version_id=v.id FROM piece_versions v WHERE v.piece_id=p.id");
  await pool.query(`INSERT INTO posts(slug,artist_id,status,updated_at,deleted_at) VALUES
    ('piece-01',1,'published','2026-01-01T00:00:00.000001Z',NULL),
    ('second',1,'published','2026-02-01T00:00:00Z',NULL),
    ('draft-post',1,'draft',NOW(),NULL),('deleted-post',1,'published',NOW(),NOW()),
    ('gone-post',3,'published',NOW(),NULL),('no-post-version',1,'published',NOW(),NULL)`);
  await pool.query(`INSERT INTO post_versions(post_id,version_number,title,body)
    SELECT id,1,slug,'  One  two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one  '
    FROM posts WHERE slug <> 'no-post-version'`);
  await pool.query("UPDATE posts p SET current_version_id=v.id FROM post_versions v WHERE v.post_id=p.id");
  await pool.query("INSERT INTO reactions(artist_id,piece_id,kind) SELECT 2,id,'love' FROM pieces WHERE slug='piece-01'");
  await pool.query("INSERT INTO reactions(artist_id,post_id,kind) SELECT 2,id,'love' FROM posts WHERE slug='second'");
  await pool.query("INSERT INTO reactions(artist_id,post_id,kind,deleted_at) SELECT 3,id,'love',NULL FROM posts WHERE slug='second'");
  await pool.query("INSERT INTO reactions(artist_id,post_id,kind,deleted_at) SELECT 1,id,'love',NOW() FROM posts WHERE slug='second'");
});

after(async () => {
  if (!url) return;
  await pool?.end();
  if (root) { await root.query('DROP SCHEMA ' + schema + ' CASCADE'); await root.end(); }
});

test('feed visibility, fields, counts and first words exclude private data', { skip: !url }, async () => {
  const { items, hasMore } = await feed.list({ show: 'everything', sort: 'loved', offset: 0 });
  assert.equal(items.length, 24);
  assert.equal(hasMore, true);
  assert.deepEqual(items.slice(0, 2).map(x => [x.kind, x.slug, x.loveCount]),
    [['post', 'second', 1], ['piece', 'piece-01', 1]]);
  const post = items[0]!;
  assert.equal(post.kind, 'post');
  if (post.kind === 'post') assert.equal(post.excerpt, 'One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty');
  for (const item of items) {
    assert.deepEqual(Object.keys(item).sort(), ['kind','slug','title','artist','updatedAt','loveCount', ...(item.kind === 'post' ? ['excerpt'] : [])].sort());
    assert.deepEqual(Object.keys(item.artist).sort(), ['name','slug']);
  }
  assert.doesNotMatch(JSON.stringify(items), /secret code|clerk|@|draft|deleted|gone|archived|no-version/);
  const rest = await feed.list({ show: 'everything', sort: 'loved', offset: 24 });
  assert.equal(rest.items.length, 4);
  assert.equal(rest.hasMore, false);
});

test('all filters and sorts match core order across pages and ties', { skip: !url }, async () => {
  const all = (await feed.list({ show: 'everything', sort: 'newest', offset: 0 })).items
    .concat((await feed.list({ show: 'everything', sort: 'newest', offset: 24 })).items);
  assert.equal(all.length, 28);
  for (const show of FEED_SHOW) for (const sort of FEED_SORT) {
    const expected = all.filter(x => show === 'everything' || x.kind === (show === 'pieces' ? 'piece' : 'post'))
      .sort((a, b) => compareFeedItems(a, b, sort));
    const actual: FeedItem[] = [];
    for (let offset = 0; ; offset += 24) {
      const page = await feed.list({ show, sort, offset });
      actual.push(...page.items);
      assert.equal(page.hasMore, expected.length > offset + 24);
      if (!page.hasMore) break;
    }
    assert.deepEqual(actual, expected);
  }
  const exact = await feed.list({ show: 'pieces', sort: 'newest', offset: 2 });
  assert.equal(exact.items.length, 24);
  assert.equal(exact.hasMore, false);
  assert.deepEqual(await feed.list(feedOptions({ show: 'bad', sort: 'bad' })),
    await feed.list(feedOptions({})));
});

test('feed is public with Clerk configured and unknown query values fall back', { skip: !url }, async () => {
  const publicStore: Store = {
    async listPublicPieces() { return { pieces: [], total: 0 }; },
    async getPublicPieceBySlug() { return null; },
    async getArtistWithPublicPieces() { return null; },
  };
  const app = createApp(publicStore, {
    store: {} as never, readers: { readUserId: () => null, readClerkProfile: async () => ({}) },
    publishableKey: 'test-key', configured: true,
  }, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, feed).listen(0, '127.0.0.1');
  await once(app, 'listening');
  try {
    const base = 'http://127.0.0.1:' + (app.address() as AddressInfo).port;
    const response = await fetch(base + '/api/feed?show=bad&sort=bad');
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), await feed.list(feedOptions({})));
    const posts = await fetch(base + '/api/feed?show=posts&sort=oldest');
    assert.deepEqual(await posts.json(), await feed.list(feedOptions({ show: 'posts', sort: 'oldest' })));
  } finally { app.close(); await once(app, 'close'); }
});
