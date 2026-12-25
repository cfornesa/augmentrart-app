import assert from 'node:assert/strict';
import test from 'node:test';
import { createPostgresStore } from '../src/server/db/store.js';
import { withDrawingSchema, seedDrawingFixture, drawingFixtureSlug } from './photoDrawingFixture.js';
import { setupDatabase } from '../src/server/db/setup.js';

const databaseUrl = process.env.DATABASE_URL;

test('Postgres setup is idempotent and all store reads keep drafts private', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  assert.ok(databaseUrl);
  await withDrawingSchema(databaseUrl, async scoped => {
  await setupDatabase(scoped);
  const seedPool = new (await import('pg')).Pool({ connectionString: scoped });
  try { await seedDrawingFixture(seedPool); } finally { await seedPool.end(); }
  const store = createPostgresStore(scoped);
  try {
    const before = await store.listPublicPieces(100, 0);
    const draftBySlugBefore = await store.getPublicPieceBySlug('paper-comet');
    const artistBefore = await store.getArtistWithPublicPieces('jun-park');

    await setupDatabase(scoped);

    const after = await store.listPublicPieces(100, 0);
    const draftBySlugAfter = await store.getPublicPieceBySlug('paper-comet');
    const artistAfter = await store.getArtistWithPublicPieces('jun-park');
    // The public photo drawing fixture is sorted last by its fixed updated_at.
    assert.equal(before.total, 7);
    assert.equal(after.total, 7);
    assert.deepEqual(after, before);
    assert.equal(draftBySlugBefore, null);
    assert.equal(draftBySlugAfter, null);
    assert.deepEqual(artistAfter, artistBefore);
    assert.ok(artistAfter);
    assert.equal(artistAfter.artist.photoUrl, null);
    assert.equal(artistAfter.pieces.length, 1);
    assert.ok(!after.pieces.some((piece) => piece.slug === 'paper-comet'));
    assert.deepEqual(after.pieces.map((piece) => piece.slug), [
      'blue-hour-choir', 'daybreak-machine', 'glass-garden', 'moss-and-metric', 'soft-signal', 'tidal-orbit', drawingFixtureSlug,
    ]);

    const page = await store.listPublicPieces(2, 2);
    assert.equal(page.total, 7);
    assert.deepEqual(page.pieces.map((piece) => piece.slug), ['glass-garden', 'moss-and-metric']);
    const beyondEnd = await store.listPublicPieces(2, 20);
    assert.equal(beyondEnd.total, 7);
    assert.deepEqual(beyondEnd.pieces, []);

    const piece = await store.getPublicPieceBySlug('tidal-orbit');
    assert.equal(piece?.artist.name, 'Mira Sol');
    assert.equal(piece?.version.versionNumber, 1);
    assert.match(piece?.version.cssCode ?? '', /min-height: 100vh/);

    const allArtists = await Promise.all(['mira-sol', 'oren-vale', 'jun-park'].map((slug) => store.getArtistWithPublicPieces(slug)));
    assert.deepEqual(allArtists.map((item) => item?.pieces.length), [3, 2, 1]);
    assert.ok(allArtists.every((item) => item?.pieces.every((entry) => entry.slug !== 'paper-comet')));

    const pool = (store as unknown as { pool: import('pg').Pool }).pool;
    await pool.query("UPDATE artists SET photo_url = 'https://img.test/private.png' WHERE slug = 'jun-park'");
    assert.equal((await store.getArtistWithPublicPieces('jun-park'))?.artist.photoUrl, null);
    await pool.query("UPDATE artists SET photo_public = TRUE WHERE slug = 'jun-park'");
    assert.equal((await store.getArtistWithPublicPieces('jun-park'))?.artist.photoUrl, 'https://img.test/private.png');
    await pool.query("UPDATE artists SET photo_public = FALSE WHERE slug = 'jun-park'");
    assert.equal((await store.getArtistWithPublicPieces('jun-park'))?.artist.photoUrl, null);
    await pool.query("UPDATE artists SET photo_url = NULL WHERE slug = 'jun-park'");
    await pool.query("UPDATE pieces SET status = 'archived' WHERE slug = 'tidal-orbit'");
    const artistWithArchive = await store.getArtistWithPublicPieces('mira-sol');
    assert.ok(artistWithArchive && !artistWithArchive.pieces.some(p => p.slug === 'tidal-orbit'));
    assert.ok(artistWithArchive.pieces.every(p => p.slug !== 'paper-comet'));
    await pool.query("UPDATE pieces SET status = 'active' WHERE slug = 'tidal-orbit'");
    await pool.query("UPDATE pieces SET deleted_at = NOW() WHERE slug = 'tidal-orbit'");
    const pieceDeletedList = await store.listPublicPieces(100, 0);
    assert.equal(pieceDeletedList.total, 6);
    assert.ok(!pieceDeletedList.pieces.some((entry) => entry.slug === 'tidal-orbit'));
    assert.equal(await store.getPublicPieceBySlug('tidal-orbit'), null);
    assert.equal((await store.getArtistWithPublicPieces('mira-sol'))?.pieces.length, 2);
    await pool.query("UPDATE pieces SET deleted_at = NULL WHERE slug = 'tidal-orbit'");

    await pool.query("UPDATE artists SET deleted_at = NOW() WHERE slug = 'oren-vale'");
    const artistDeletedList = await store.listPublicPieces(100, 0);
    assert.equal(artistDeletedList.total, 5);
    assert.ok(!artistDeletedList.pieces.some((entry) => ['moss-and-metric', 'daybreak-machine'].includes(entry.slug)));
    assert.equal(await store.getArtistWithPublicPieces('oren-vale'), null);
    assert.equal(await store.getPublicPieceBySlug('moss-and-metric'), null);
    assert.equal(await store.getPublicPieceBySlug('daybreak-machine'), null);
    await pool.query("UPDATE artists SET deleted_at = NULL WHERE slug = 'oren-vale'");

    assert.deepEqual(await store.listPublicPieces(100, 0), before);
    assert.deepEqual(await store.getArtistWithPublicPieces('oren-vale'), allArtists[1]);
    assert.ok(await store.getPublicPieceBySlug('moss-and-metric'));
  } finally {
    // Pool is closed below through the store's owned test pool lifecycle.
    await (store as unknown as { pool?: { end: () => Promise<void> } }).pool?.end();
  }
  });
});
