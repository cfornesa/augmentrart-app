import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { Pool } from 'pg';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresReactionStore } from '../src/server/db/reactionStore.js';
import { PostgresStore } from '../src/server/db/store.js';
import { PostgresPostStore } from '../src/server/db/postStore.js';

const url = process.env.DATABASE_URL;
const schema = 'reactions_test_' + process.pid + '_' + Date.now();
let root: Pool;
let pool: Pool;
let reactions: PostgresReactionStore;
before(async () => {
  if (!url) return;
  root = new Pool({ connectionString: url });
  await root.query('CREATE SCHEMA ' + schema);
  const scoped = new URL(url);
  scoped.searchParams.set('options', '-c search_path=' + schema);
  pool = new Pool({ connectionString: scoped.toString() });
  await migrateDatabase(scoped.toString());
  reactions = new PostgresReactionStore(pool);
  await pool.query("INSERT INTO artists(slug,name) VALUES ('author','Author'),('liker','Liker'),('other','Other')");
  await pool.query("INSERT INTO pieces(slug,artist_id,title,status) VALUES ('piece',1,'Piece','active')");
  await pool.query("INSERT INTO piece_versions(piece_id,version_number) VALUES (1,1)");
  await pool.query('UPDATE pieces SET current_version_id=1 WHERE id=1');
  await pool.query("INSERT INTO posts(slug,artist_id,status) VALUES ('post',1,'published')");
  await pool.query("INSERT INTO post_versions(post_id,version_number,title,body) VALUES (1,1,'Post','Body')");
  await pool.query('UPDATE posts SET current_version_id=1 WHERE id=1');
});
after(async () => {
  if (!url) return;
  await pool?.end();
  if (root) { await root.query('DROP SCHEMA ' + schema + ' CASCADE'); await root.end(); }
});

test('love is idempotent and removal and restoration retain the same row', { skip: !url }, async () => {
  assert.equal(await reactions.setLove(2,'piece','piece',true),1);
  assert.equal(await reactions.setLove(2,'piece','piece',true),1);
  const id = (await pool.query('SELECT id FROM reactions WHERE piece_id=1')).rows[0].id;
  assert.equal(await reactions.setLove(2,'piece','piece',false),0);
  assert.ok((await pool.query('SELECT deleted_at FROM reactions WHERE id=$1',[id])).rows[0].deleted_at);
  assert.equal(await reactions.setLove(2,'piece','piece',false),0);
  assert.equal(await reactions.setLove(2,'piece','piece',true),1);
  assert.deepEqual((await pool.query('SELECT id,deleted_at FROM reactions WHERE piece_id=1')).rows,[{ id, deleted_at: null }]);
});

test('post and piece counts exclude deleted artists and appear in public reads', { skip: !url }, async () => {
  assert.equal(await reactions.setLove(2,'post','post',true),1);
  assert.equal(await reactions.setLove(3,'post','post',true),2);
  await pool.query('UPDATE artists SET deleted_at=NOW() WHERE id=2');
  const pieces = new PostgresStore(pool);
  const posts = new PostgresPostStore(pool);
  assert.equal((await pieces.getPublicPieceBySlug('piece'))?.loveCount,0);
  assert.equal((await pieces.listPublicPieces(24,0)).pieces[0]?.loveCount,0);
  assert.equal((await pieces.getArtistWithPublicPieces('author'))?.pieces[0]?.loveCount,0);
  assert.equal((await posts.read(null,'post'))?.loveCount,1);
  await pool.query('UPDATE artists SET deleted_at=NULL WHERE id=2');
  assert.equal((await posts.read(null,'post'))?.loveCount,2);
  assert.equal(await reactions.setLove(3,'post','post',false),1);
});

test('own state reads true or false and hides unknown targets', { skip: !url }, async () => {
  await pool.query('DELETE FROM reactions');
  for (const [target,slug] of [['piece','piece'],['post','post']] as const) {
    await reactions.setLove(2,target,slug,true);
    assert.deepEqual(await reactions.readLove(2,target,slug),{ loved: true, loveCount: 1 });
    assert.deepEqual(await reactions.readLove(3,target,slug),{ loved: false, loveCount: 1 });
    await reactions.setLove(2,target,slug,false);
    assert.deepEqual(await reactions.readLove(2,target,slug),{ loved: false, loveCount: 0 });
    assert.equal(await reactions.readLove(2,target,'missing'),null);
  }
});

test('database enforces one target and the single reaction kind', { skip: !url }, async () => {
  await assert.rejects(pool.query("INSERT INTO reactions(artist_id,kind) VALUES (1,'love')"), { code:'23514' });
  await assert.rejects(pool.query("INSERT INTO reactions(artist_id,piece_id,post_id,kind) VALUES (1,1,1,'love')"), { code:'23514' });
  await assert.rejects(pool.query("INSERT INTO reactions(artist_id,piece_id,kind) VALUES (1,1,'like')"), { code:'23514' });
  await assert.rejects(pool.query("INSERT INTO reactions(artist_id,piece_id,kind) VALUES (2,1,'love')"), { code:'23505' });
});
