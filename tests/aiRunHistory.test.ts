import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import express from 'express';
import { Pool } from 'pg';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresAiStore } from '../src/server/db/aiStore.js';
import { createAiRoutes } from '../src/server/features/ai/routes.js';
import type { WorkspaceStore } from '../src/server/db/workspaceStore.js';
import type { AiGenerator } from '../src/server/ai/generate.js';

const databaseUrl = process.env.DATABASE_URL;
test('private reference run history preserves counts and never creates media', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  assert.ok(databaseUrl);
  await migrateDatabase(databaseUrl);
  await migrateDatabase(databaseUrl);
  const pool = new Pool({ connectionString: databaseUrl });
  const ids = await pool.query<{ id: number }>("INSERT INTO artists (slug, name) VALUES ('history-one','One'), ('history-two','Two') RETURNING id");
  const [one, two] = ids.rows.map(row => row.id);
  const store = new PostgresAiStore(pool);
  const generator: AiGenerator = {
    async create() { return { ok: false, error: 'ai_unavailable', reachedProvider: true }; },
    async edit() { return { ok: false, error: 'ai_unavailable', reachedProvider: true }; },
  };
  const app = express();
  app.use(express.json());
  app.use('/api', createAiRoutes({
    readers: {
      configured: true,
      readUserId(req) { return (req as { headers: Record<string, string> }).headers.authorization ?? null; },
      lookup: { async findArtistByClerkUserId(id) { return id === 'one' ? { id: one!, deleted: false } : id === 'two' ? { id: two!, deleted: false } : null; } },
    },
    aiStore: store, workspaceStore: {} as WorkspaceStore, generator, provider: 'mistral', model: 'mistral-medium-latest', configured: true, stub: false,
  }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/ai';
  const image = { contentType: 'image/gif', base64: Buffer.from('GIF89a').toString('base64') };
  async function call(path: string, user = 'one', method = 'GET', body?: unknown) {
    return fetch(base + path, { method, headers: { ...(user ? { authorization: user } : {}), 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  }
  try {
    assert.equal((await call('/pieces', 'one', 'POST', { prompt: 'A moving picture', image })).status, 502);
    assert.equal((await call('/pieces', 'one', 'POST', { prompt: 'Text only' })).status, 502);
    const rows = await pool.query('SELECT * FROM ai_runs ORDER BY id');
    assert.equal(rows.rows[0].status, 'failed');
    assert.equal(rows.rows[0].prompt, 'A moving picture');
    assert.deepEqual(rows.rows[0].reference_bytes, Buffer.from(image.base64, 'base64'));
    assert.equal(rows.rows[0].reference_type, image.contentType);
    assert.deepEqual([rows.rows[1].prompt, rows.rows[1].reference_bytes, rows.rows[1].reference_type], [null, null, null]);
    assert.equal(Number((await pool.query('SELECT count(*) FROM files')).rows[0].count), 0);
    const id = rows.rows[0].id;
    const listing = await call('/runs');
    assert.equal(listing.status, 200);
    assert.deepEqual((await listing.json()).runs.map((r: { id: number }) => r.id), [id]);
    for (const user of ['two', '']) {
      const otherList = await call('/runs', user);
      assert.equal(otherList.status, user ? 200 : 404);
      if (user) assert.deepEqual((await otherList.json()).runs, []);
      assert.equal((await call('/runs/' + id, user)).status, 404);
      assert.equal((await call('/runs/' + id + '/picture', user)).status, 404);
      assert.equal((await call('/runs/' + id, user, 'DELETE')).status, 404);
    }
    const picture = await call('/runs/' + id + '/picture');
    assert.equal(picture.headers.get('cache-control'), 'private, no-store');
    assert.equal(picture.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(picture.headers.get('content-type'), 'image/gif');
    assert.deepEqual(Buffer.from(await picture.arrayBuffer()), Buffer.from(image.base64, 'base64'));
    const before = await store.remaining(one!);
    assert.equal((await call('/runs/' + id, 'one', 'DELETE')).status, 204);
    assert.deepEqual(await store.remaining(one!), before);
    const cleared = (await pool.query('SELECT prompt, reference_bytes, reference_type FROM ai_runs WHERE id=$1', [id])).rows[0];
    assert.deepEqual(cleared, { prompt: null, reference_bytes: null, reference_type: null });
    assert.deepEqual((await (await call('/runs')).json()).runs, []);
  } finally {
    server.close();
    await once(server, 'close');
    await pool.end();
  }
});
