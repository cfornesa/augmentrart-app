import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { Pool } from 'pg';
import { createPhotoRoutes } from '../src/server/features/photo/routes.js';
import { PostgresWorkspaceStore, PieceSlugTakenError } from '../src/server/db/workspaceStore.js';
import { PostgresEditorStore } from '../src/server/db/editorStore.js';
import { migrateDatabase } from '../src/server/db/migrate.js';

test('photo creation rejects malformed addresses before making a piece', async () => {
  const created: unknown[][] = [];
  const app = express(); app.use(express.json());
  app.use('/api', createPhotoRoutes({
    files: { async findLiveForLiveArtist() { return { id: 'a'.repeat(32), artistId: 1, role: 'image', confirmedAt: 'now', altText: 'Photo' }; } },
    workspace: { async createDraft(...args: unknown[]) { if (args[5] === 'taken-address') throw new PieceSlugTakenError(); created.push(args); return { slug: 'free-address' }; } },
  } as unknown as Parameters<typeof createPhotoRoutes>[0], {
    configured: true, lookup: { async findArtistByClerkUserId() { return { id: 1, deleted: false }; } }, readUserId: () => 'owner',
  }));
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  try {
    const url = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/photo/pieces';
    for (const slug of ['', 'Bad Address', 'a--b', 'x'.repeat(41)]) {
      const response = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ fileId: 'a'.repeat(32), title: 'Photo', slug }) });
      assert.equal(response.status, 400);
      assert.deepEqual(await response.json(), { error: 'invalid', field: 'slug' });
    }
    const taken = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ fileId: 'a'.repeat(32), title: 'Photo', slug: 'taken-address' }) });
    assert.equal(taken.status, 409);
    assert.deepEqual(await taken.json(), { error: 'slug_taken' });
    assert.equal(created.length, 0);
    const response = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ fileId: 'a'.repeat(32), title: 'Photo', slug: 'free-address' }) });
    assert.equal(response.status, 201);
    assert.equal(created[0]?.[5], 'free-address');
  } finally { server.close(); await once(server, 'close'); }
});

test('photo creation stores the requested global address and rejects a taken address without inserting', { skip: !process.env.DATABASE_URL }, async () => {
  const url = process.env.DATABASE_URL!;
  await migrateDatabase(url);
  const pool = new Pool({ connectionString: url });
  try {
    const owner = (await pool.query<{id:number}>("INSERT INTO artists (slug,name) VALUES ('creation-owner','Owner') RETURNING id")).rows[0]!.id;
    const other = (await pool.query<{id:number}>("INSERT INTO artists (slug,name) VALUES ('creation-other','Other') RETURNING id")).rows[0]!.id;
    const store = new PostgresWorkspaceStore(pool);
    const result = await store.createDraft(owner, 'Photo title', 'blank', undefined, true, 'free-address');
    assert.equal(result.slug, 'free-address');
    assert.equal((await new PostgresEditorStore(pool).read(owner, 'free-address'))?.piece.slug, 'free-address');
    await assert.rejects(store.createDraft(other, 'Another title', 'blank', undefined, true, 'free-address'), /taken/i);
    assert.equal((await pool.query("SELECT id FROM pieces WHERE artist_id=$1", [other])).rowCount, 0);
  } finally { await pool.end(); }
});
