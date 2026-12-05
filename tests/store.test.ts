import assert from 'node:assert/strict';
import test from 'node:test';
import { createPostgresStore } from '../src/server/db/store.js';
import { setupDatabase } from '../src/server/db/setup.js';

const databaseUrl = process.env.DATABASE_URL;

test('Postgres setup is idempotent and all store reads keep drafts private', { skip: !databaseUrl && 'DATABASE_URL is unset' }, async () => {
  assert.ok(databaseUrl);
  await setupDatabase(databaseUrl);
  const store = createPostgresStore(databaseUrl);
  try {
    const before = await store.listPublicPieces(100, 0);
    const draftBySlugBefore = await store.getPublicPieceBySlug('paper-comet');
    const artistBefore = await store.getArtistWithPublicPieces('jun-park');

    await setupDatabase(databaseUrl);

    const after = await store.listPublicPieces(100, 0);
    const draftBySlugAfter = await store.getPublicPieceBySlug('paper-comet');
    const artistAfter = await store.getArtistWithPublicPieces('jun-park');
    assert.equal(before.total, 6);
    assert.equal(after.total, 6);
    assert.deepEqual(after, before);
    assert.equal(draftBySlugBefore, null);
    assert.equal(draftBySlugAfter, null);
    assert.deepEqual(artistAfter, artistBefore);
    assert.ok(artistAfter);
    assert.equal(artistAfter.pieces.length, 1);
    assert.ok(!after.pieces.some((piece) => piece.slug === 'paper-comet'));
    assert.deepEqual(after.pieces.map((piece) => piece.slug), [
      'blue-hour-choir', 'daybreak-machine', 'glass-garden', 'moss-and-metric', 'soft-signal', 'tidal-orbit',
    ]);

    const page = await store.listPublicPieces(2, 2);
    assert.equal(page.total, 6);
    assert.deepEqual(page.pieces.map((piece) => piece.slug), ['glass-garden', 'moss-and-metric']);
    const beyondEnd = await store.listPublicPieces(2, 20);
    assert.equal(beyondEnd.total, 6);
    assert.deepEqual(beyondEnd.pieces, []);

    const piece = await store.getPublicPieceBySlug('tidal-orbit');
    assert.equal(piece?.artist.name, 'Mira Sol');
    assert.equal(piece?.version.versionNumber, 1);
    assert.match(piece?.version.cssCode ?? '', /min-height: 100vh/);

    const allArtists = await Promise.all(['mira-sol', 'oren-vale', 'jun-park'].map((slug) => store.getArtistWithPublicPieces(slug)));
    assert.deepEqual(allArtists.map((item) => item?.pieces.length), [3, 2, 1]);
    assert.ok(allArtists.every((item) => item?.pieces.every((entry) => entry.slug !== 'paper-comet')));
  } finally {
    // Pool is closed below through the store's owned test pool lifecycle.
    await (store as unknown as { pool?: { end: () => Promise<void> } }).pool?.end();
  }
});
