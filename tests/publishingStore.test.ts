import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { Pool } from 'pg';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresStore } from '../src/server/db/store.js';
import { PostgresPublishingStore } from '../src/server/db/publishingStore.js';
import { createRoutes } from '../src/server/routes.js';
import { createPublishingRoutes } from '../src/server/features/publishing/routes.js';
import type { OwnerLookup } from '../src/server/db/ownerLookup.js';

const databaseUrl = process.env.DATABASE_URL;

test('publishing store updates public visibility, keeps ownership and soft-delete rules', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  assert.ok(databaseUrl);
  const schema = `publishing_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: databaseUrl });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(databaseUrl); scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  let server: ReturnType<express.Express['listen']> | undefined;
  try {
    await migrateDatabase(scoped.toString());
    const artists = await pool.query<{ id: number }>("INSERT INTO artists (slug, name) VALUES ('publishing-one', 'One'), ('publishing-two', 'Two') RETURNING id");
    const [one, two] = artists.rows.map((row) => row.id);
    async function addPiece(slug: string, artistId: number, version: boolean) {
      const p = await pool.query<{ id: number }>("INSERT INTO pieces (slug, artist_id, title, status) VALUES ($1, $2, $1, 'draft') RETURNING id", [slug, artistId]);
      let versionId: number | null = null;
      if (version) versionId = (await pool.query<{ id: number }>("INSERT INTO piece_versions (piece_id, version_number, html_code) VALUES ($1, 1, $2) RETURNING id", [p.rows[0]!.id, `<main>${slug}</main>`])).rows[0]!.id;
      if (versionId) await pool.query('UPDATE pieces SET current_version_id = $1 WHERE id = $2', [versionId, p.rows[0]!.id]);
    }
    await addPiece('publish-target', one!, true);
    await addPiece('publish-no-version', one!, false);
    await addPiece('publish-other', two!, true);
    await addPiece('publish-deleted', one!, true);
    await pool.query("UPDATE pieces SET deleted_at = NOW() WHERE slug = 'publish-deleted'");
    await pool.query("UPDATE pieces SET description = 'keep this' WHERE slug = 'publish-target'");
    const store = new PostgresPublishingStore(pool);
    const lookup: OwnerLookup = { async findArtistByClerkUserId(id) { return id === 'owner' ? { id: one!, deleted: false } : id === 'other' ? { id: two!, deleted: false } : null; } };
    const app = express(); app.use(express.json());
    app.use('/api', createRoutes(new PostgresStore(pool)));
    app.use('/api', createPublishingRoutes(store, { lookup, configured: true, readUserId: (req) => (req as { headers?: Record<string, string> }).headers?.authorization === 'Bearer owner' ? 'owner' : (req as { headers?: Record<string, string> }).headers?.authorization === 'Bearer other' ? 'other' : null }));
    server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const request = (path: string, method = 'GET', body?: unknown, auth = 'Bearer owner') => fetch(`${base}${path}`, { method, headers: { authorization: auth, 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });

    assert.equal((await request('/api/publishing/pieces/publish-target/status', 'POST', { to: 'active' })).status, 200);
    assert.equal((await store.read(one!, 'publish-target'))?.description, 'keep this');
    assert.equal((await request('/api/pieces')).status, 200);
    const list = await (await request('/api/pieces')).json() as { pieces: { slug: string }[] };
    assert.equal(list.pieces[0]?.slug, 'publish-target');
    assert.equal((await request('/api/pieces/publish-target')).status, 200);
    const render = await request('/api/pieces/publish-target/render'); assert.equal(render.status, 200); assert.match(await render.text(), /<main>publish-target<\/main>/);

    assert.equal(await store.changeStatus(one!, 'publish-target', 'active'), 'not_allowed');
    assert.equal((await request('/api/publishing/pieces/publish-target/status', 'POST', { to: 'draft' })).status, 200);
    for (const path of ['/api/pieces/publish-target', '/api/pieces/publish-target/render']) assert.equal((await request(path)).status, 404);
    assert.equal((await request('/api/publishing/pieces/publish-target/status', 'POST', { to: 'active', description: 'new description' })).status, 200);
    assert.equal((await store.read(one!, 'publish-target'))?.description, 'new description');
    assert.equal((await request('/api/publishing/pieces/publish-target/status', 'POST', { to: 'draft' })).status, 200);
    assert.equal((await store.read(one!, 'publish-target'))?.description, 'new description');
    for (const to of ['active', 'archived'] as const) {
      if (to === 'archived') await store.changeStatus(one!, 'publish-target', 'active');
      assert.equal((await request('/api/publishing/pieces/publish-target/status', 'POST', { to })).status, 200);
      if (to === 'archived') {
        for (const path of ['/api/pieces/publish-target', '/api/pieces/publish-target/render']) assert.equal((await request(path)).status, 404);
      }
    }
    assert.equal((await request('/api/publishing/pieces/publish-no-version/status', 'POST', { to: 'active' })).status, 409);
    assert.equal((await request('/api/publishing/pieces/publish-deleted')).status, 404);
    assert.equal((await request('/api/publishing/pieces/publish-deleted/status', 'POST', { to: 'active' })).status, 404);
    assert.equal((await request('/api/publishing/pieces/publish-target', 'GET', undefined, 'Bearer other')).status, 404);
    assert.equal(await store.changeStatus(two!, 'publish-target', 'active'), 'not_found');
    assert.equal((await pool.query("SELECT count(*)::int AS count FROM schema_migrations WHERE version LIKE '%publishing%'")).rows[0]!.count, 0);
  } finally {
    if (server) { server.close(); await once(server, 'close'); }
    await pool.end(); await admin.query(`DROP SCHEMA ${schema} CASCADE`); await admin.end();
  }
});
