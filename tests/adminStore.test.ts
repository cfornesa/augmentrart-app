import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import express from 'express';
import type { AddressInfo } from 'node:net';
import { Pool } from 'pg';
import { setupDatabase } from '../src/server/db/setup.js';
import { PostgresAdminStore } from '../src/server/db/adminStore.js';
import { PostgresStore } from '../src/server/db/store.js';
import { PostgresWorkspaceStore } from '../src/server/db/workspaceStore.js';
import { PostgresPublishingStore } from '../src/server/db/publishingStore.js';
import { createWorkspaceRoutes } from '../src/server/features/workspace/routes.js';
import { createPublishingRoutes } from '../src/server/features/publishing/routes.js';
import type { OwnerLookup } from '../src/server/db/ownerLookup.js';

const databaseUrl = process.env.DATABASE_URL;

test('admin store soft deletes and restores pieces and artists while public and workspace reads hide them', {
  skip: !databaseUrl && 'DATABASE_URL is unset',
}, async () => {
  assert.ok(databaseUrl);
  const schema = `admin_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: databaseUrl });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(databaseUrl); scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  let server: ReturnType<express.Express['listen']> | undefined;
  try {
    await setupDatabase(scoped.toString());
    const artist = await pool.query<{ id: number }>("INSERT INTO artists (slug, name, clerk_user_id) VALUES ('admin-artist', 'Admin Artist', 'private-clerk-id') RETURNING id");
    const piece = await pool.query<{ id: number }>("INSERT INTO pieces (slug, artist_id, title, status) VALUES ('admin-piece', $1, 'Admin Piece', 'active') RETURNING id", [artist.rows[0]!.id]);
    const version = await pool.query<{ id: number }>("INSERT INTO piece_versions (piece_id, version_number, html_code) VALUES ($1, 1, '<p>public</p>') RETURNING id", [piece.rows[0]!.id]);
    await pool.query('UPDATE pieces SET current_version_id = $1 WHERE id = $2', [version.rows[0]!.id, piece.rows[0]!.id]);
    const store = new PostgresAdminStore(pool);
    const publicStore = new PostgresStore(pool);
    const workspace = new PostgresWorkspaceStore(pool);
    const publishing = new PostgresPublishingStore(pool);
    const counts = async () => (await pool.query<{ artists: number; pieces: number; versions: number }>(
      `SELECT (SELECT count(*)::int FROM artists) AS artists, (SELECT count(*)::int FROM pieces) AS pieces,
       (SELECT count(*)::int FROM piece_versions) AS versions`,
    )).rows[0]!;
    const initialCounts = await counts();
    const allArtists = await store.listArtists(); const allPieces = await store.listPieces();
    assert.equal(allArtists.find((row) => row.slug === 'admin-artist')?.pieceCount, 1);
    assert.equal(allPieces.find((row) => row.slug === 'admin-piece')?.artist.deleted, false);
    assert.doesNotMatch(JSON.stringify([allArtists, allPieces]), /clerk|@/i);

    const hiddenPiece = await store.setPieceDeleted('admin-piece', true); assert.equal(hiddenPiece?.deleted, true);
    assert.equal((await publicStore.listPublicPieces(20, 0)).pieces.some((row) => row.slug === 'admin-piece'), false);
    assert.equal((await publicStore.getPublicPieceBySlug('admin-piece')), null);
    assert.equal((await workspace.listOwnPieces(artist.rows[0]!.id)).some((row) => row.slug === 'admin-piece'), false);
    assert.equal(await publishing.changeStatus(artist.rows[0]!.id, 'admin-piece', 'draft'), 'not_found');
    assert.ok(await store.setPieceDeleted('admin-piece', false));
    assert.ok(await publicStore.getPublicPieceBySlug('admin-piece'));

    const hiddenArtist = await store.setArtistDeleted('admin-artist', true); assert.equal(hiddenArtist?.deleted, true);
    const pieceUnderDeletedArtist = (await store.listPieces()).find((row) => row.slug === 'admin-piece');
    assert.equal(pieceUnderDeletedArtist?.artist.deleted, true);
    assert.equal((await publicStore.listPublicPieces(20, 0)).pieces.some((row) => row.slug === 'admin-piece'), false);
    assert.equal(await publicStore.getArtistWithPublicPieces('admin-artist'), null);
    const lookup: OwnerLookup = { async findArtistByClerkUserId(userId) {
      if (userId !== 'private-clerk-id') return null;
      const row = await pool.query<{ deleted: boolean }>('SELECT deleted_at IS NOT NULL AS deleted FROM artists WHERE id = $1', [artist.rows[0]!.id]);
      return { id: artist.rows[0]!.id, deleted: row.rows[0]!.deleted };
    } };
    const app = express();
    app.use('/api', createWorkspaceRoutes(workspace, { configured: true, lookup, readUserId: () => 'private-clerk-id' }));
    app.use('/api', createPublishingRoutes(publishing, { configured: true, lookup, readUserId: () => 'private-clerk-id' }));
    server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
    const response = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/workspace/pieces`);
    assert.equal(response.status, 410);
    const publishResponse = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/publishing/pieces/admin-piece/status`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to: 'draft' }),
    });
    assert.equal(publishResponse.status, 410);
    assert.ok(await store.setArtistDeleted('admin-artist', false));
    assert.ok(await publicStore.getPublicPieceBySlug('admin-piece'));
    assert.deepEqual(await counts(), initialCounts);
  } finally {
    if (server) { server.close(); await once(server, 'close'); }
    await pool.end(); await admin.query(`DROP SCHEMA ${schema} CASCADE`); await admin.end();
  }
});
