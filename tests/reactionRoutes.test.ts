import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { Pool } from 'pg';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresReactionStore } from '../src/server/db/reactionStore.js';
import { PostgresStore } from '../src/server/db/store.js';
import { PostgresPostStore } from '../src/server/db/postStore.js';
import { createReactionRoutes } from '../src/server/features/reactions/routes.js';
import { createPostRoutes } from '../src/server/features/posts/routes.js';
import { createRoutes } from '../src/server/routes.js';

const url = process.env.DATABASE_URL;
const schema = 'reaction_routes_test_' + process.pid + '_' + Date.now();
let root: Pool;
let pool: Pool;
let server: ReturnType<ReturnType<typeof express>['listen']>;
let base: string;
before(async () => {
  if (!url) return;
  root = new Pool({ connectionString: url });
  await root.query('CREATE SCHEMA ' + schema);
  const scoped = new URL(url);
  scoped.searchParams.set('options', '-c search_path=' + schema);
  pool = new Pool({ connectionString: scoped.toString() });
  await migrateDatabase(scoped.toString());
  await pool.query("INSERT INTO artists(slug,name) VALUES ('author','Author'),('liker','Liker')");
  await pool.query("INSERT INTO pieces(slug,artist_id,title,status,deleted_at) VALUES ('public',1,'Public','active',NULL),('draft',1,'Draft','draft',NULL),('deleted',1,'Deleted','active',NOW())");
  await pool.query('INSERT INTO piece_versions(piece_id,version_number) VALUES (1,1),(2,1),(3,1)');
  await pool.query('UPDATE pieces SET current_version_id=id');
  await pool.query("INSERT INTO posts(slug,artist_id,status,deleted_at) VALUES ('public',1,'published',NULL),('draft',1,'draft',NULL),('deleted',1,'published',NOW())");
  await pool.query("INSERT INTO post_versions(post_id,version_number,title,body) VALUES (1,1,'T','B'),(2,1,'T','B'),(3,1,'T','B')");
  await pool.query('UPDATE posts SET current_version_id=id');
  const readers = {
    configured: true,
    readUserId: (req: unknown) => (req as express.Request).headers.authorization ?? null,
    lookup: { async findArtistByClerkUserId(id: string) { return id === 'liker' ? { id: 2, deleted: false } : null; } },
  };
  const app = express();
  app.use('/api',createRoutes(new PostgresStore(pool)));
  app.use('/api',createPostRoutes(new PostgresPostStore(pool),readers));
  app.use('/api',createReactionRoutes(new PostgresReactionStore(pool),readers));
  server = app.listen(0, '127.0.0.1');
  await once(server,'listening');
  base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api';
});
after(async () => {
  if (!url) return;
  if (server) { server.close(); await once(server,'close'); }
  await pool?.end();
  if (root) { await root.query('DROP SCHEMA ' + schema + ' CASCADE'); await root.end(); }
});
function request(path: string, method = 'GET', user?: string) {
  return fetch(base + path,{ method, headers: user ? { authorization: user } : {} });
}

test('visitors cannot react and non-public targets are hidden', { skip: !url }, async () => {
  for (const type of ['pieces','posts']) {
    assert.equal((await request('/' + type + '/public/love','POST')).status,401);
    assert.equal((await request('/' + type + '/public/love','DELETE')).status,401);
    for (const slug of ['draft','deleted','missing']) {
      for (const method of ['POST','DELETE'])
        assert.equal((await request('/' + type + '/' + slug + '/love',method,'liker')).status,404);
    }
  }
});

test('signed-in actions and public reads agree without a read token', { skip: !url }, async () => {
  for (const type of ['pieces','posts']) {
    const path = '/' + type + '/public';
    for (const [method,count] of [['POST',1],['POST',1],['DELETE',0],['POST',1]] as const) {
      const response = await request(path + '/love',method,'liker');
      assert.equal(response.status,200);
      assert.deepEqual(await response.json(),{ loved: method === 'POST', loveCount: count });
      const body = await (await request(path)).json() as { piece?: { loveCount: number }; post?: { loveCount: number } };
      assert.equal((body.piece ?? body.post)?.loveCount,count);
    }
  }
  const list = await (await request('/pieces')).json() as { pieces: { loveCount: number }[] };
  const artist = await (await request('/artists/author')).json() as { pieces: { loveCount: number }[] };
  assert.equal(list.pieces[0]?.loveCount,1);
  assert.equal(artist.pieces[0]?.loveCount,1);
});

test('own state is read by the signed-in artist alone, on public targets', { skip: !url }, async () => {
  for (const type of ['pieces','posts']) {
    const path = '/' + type + '/public/love';
    await request(path,'DELETE','liker');
    assert.deepEqual(await (await request(path,'GET','liker')).json(),{ loved: false, loveCount: 0 });
    await request(path,'POST','liker');
    assert.deepEqual(await (await request(path,'GET','liker')).json(),{ loved: true, loveCount: 1 });
    assert.equal((await request(path)).status,401);
    for (const slug of ['draft','deleted','missing'])
      assert.equal((await request('/' + type + '/' + slug + '/love','GET','liker')).status,404);
  }
});
