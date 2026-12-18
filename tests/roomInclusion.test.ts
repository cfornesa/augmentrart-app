import test from 'node:test';
import assert from 'node:assert/strict';
import { readSetting, writeSetting, isSettingOnlyChange } from '../src/core/pieceRegistry.js';
import { roomIncluded } from '../src/core/roomInclusion.js';
import { Pool } from 'pg';
import { setupDatabase } from '../src/server/db/setup.js';
import { PostgresStore } from '../src/server/db/store.js';

test('room inclusion defaults on and both settings doors can block and restore it', () => {
  const base = '<main>Art</main>';
  assert.equal(roomIncluded(base), true);
  const manual = writeSetting(base, 'off', 'platform-room');
  assert.equal(roomIncluded(manual), false);
  const explicit = '<main>Art</main><div id="augmentrart-settings" data-platform-room="off" hidden></div>';
  assert.equal(isSettingOnlyChange(writeSetting(base, 'on', 'platform-room'), explicit), true);
  assert.equal(readSetting(explicit, 'platform-room'), 'off');
  assert.equal(roomIncluded(writeSetting(manual, 'on', 'platform-room')), true);
  assert.equal(roomIncluded('<div id="augmentrart-settings" data-platform-room="invalid"></div>'), true);
});

test('blocking affects only the platform room, before pagination', { skip: !process.env.DATABASE_URL }, async () => {
  const url = process.env.DATABASE_URL!;
  const admin = new Pool({ connectionString: url });
  const schema = `room_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(url); scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await setupDatabase(scoped.toString());
    const store = new PostgresStore(pool);
    const gallery = await store.listPublicPieces(100, 0);
    const artist = await store.getArtistWithPublicPieces('mira-sol');
    const piece = await store.getPublicPieceBySlug('tidal-orbit');
    assert.ok(piece);
    const blocked = writeSetting(piece.version.htmlCode, 'off', 'platform-room');
    await pool.query('UPDATE piece_versions SET html_code = $1 WHERE id = (SELECT current_version_id FROM pieces WHERE slug = $2)', [blocked, piece.slug]);
    const room = await store.listPublicPieces(100, 0, true);
    assert.equal(room.total, gallery.total - 1);
    assert.ok(!room.pieces.some(p => p.slug === piece.slug));
    assert.deepEqual((await store.listPublicPieces(2, 1, true)).pieces, room.pieces.slice(1, 3));
    assert.deepEqual(await store.listPublicPieces(100, 0), gallery);
    assert.deepEqual(await store.getArtistWithPublicPieces('mira-sol'), artist);
    assert.ok(await store.getPublicPieceBySlug(piece.slug));
  } finally {
    await pool.end();
    await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
});
