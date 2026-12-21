import assert from 'node:assert/strict';
import test from 'node:test';
import { Pool } from 'pg';
import { isGalleryAtmosphere, roomAtmospherePath } from '../src/core/galleryAtmosphere.js';
import { roomAtmospherePlayback, initialRoomSound } from '../src/web/components/roomSound.js';
import { PostgresStore } from '../src/server/db/store.js';
import { migrateDatabase } from '../src/server/db/migrate.js';

const setting = { source: 'file' as const, fileId: 'a'.repeat(32), mic: false as const };

test('atmosphere accepts only file settings and known mic effects', () => {
  assert.ok(isGalleryAtmosphere(setting));
  assert.ok(isGalleryAtmosphere({ ...setting, mic: { effects: ['chorus'] } }));
  for (const value of [null, {}, { ...setting, source: 'generated' }, { ...setting, fileId: '../audio' },
    { ...setting, mic: true }, { ...setting, mic: { effects: ['unknown'] } },
    { ...setting, mic: { effects: ['chorus', 'chorus'] } }, { ...setting, code: 'x' }]) {
    assert.equal(isGalleryAtmosphere(value), false);
  }
});

test('room playback yields on entry and navigation and resumes on exit with sound gates intact', () => {
  assert.equal(roomAtmospherePath(null, '/files/a', null), '');
  assert.equal(roomAtmospherePath(setting, '/files/a', null), '/files/a');
  for (const index of [0, 1, 2]) assert.equal(roomAtmospherePath(setting, '/files/a', index), '');
  assert.equal(roomAtmospherePath(setting, '/files/a', null), '/files/a');
  assert.equal(roomAtmospherePlayback(initialRoomSound()).playing, false);
  assert.deepEqual(roomAtmospherePlayback({ engineOn: true, muted: true, volume: .3 }), { playing: false, volume: .3 });
  assert.deepEqual(roomAtmospherePlayback({ engineOn: true, muted: false, volume: .3 }), { playing: true, volume: .3 });
});

test('artist atmosphere is owned, audio-only, nullable and publicly addressable', { skip: !process.env.DATABASE_URL }, async () => {
  const url = process.env.DATABASE_URL!;
  const schema = 'atmosphere_test_' + process.pid + '_' + Math.random().toString(36).slice(2);
  const admin = new Pool({ connectionString: url });
  await admin.query('CREATE SCHEMA ' + schema);
  const scoped = new URL(url); scoped.searchParams.set('options', '-c search_path=' + schema);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await migrateDatabase(scoped.toString());
    const artists = await pool.query<{ id: number }>("INSERT INTO artists (slug, name) VALUES ('one','One'),('two','Two') RETURNING id");
    const [one, two] = artists.rows;
    await pool.query("INSERT INTO files (id, artist_id, object_name, role, content_type, size_bytes, original_name) VALUES ($1,$2,'audio.wav','audio','audio/wav',10,'audio.wav')", [setting.fileId, one!.id]);
    const store = new PostgresStore(pool);
    assert.deepEqual(await store.getOwnedAtmosphere(one!.id, 'one'), { atmosphere: null });
    assert.equal(await store.getOwnedAtmosphere(two!.id, 'one'), null);
    assert.equal(await store.setOwnedAtmosphere(two!.id, 'one', setting), false);
    assert.equal(await store.setOwnedAtmosphere(two!.id, 'two', setting), false);
    assert.equal(await store.setOwnedAtmosphere(one!.id, 'one', setting), true);
    assert.deepEqual(await store.getOwnedAtmosphere(one!.id, 'one'), { atmosphere: setting });
    assert.deepEqual((await store.getArtistWithPublicPieces('one'))?.artist.atmosphere, setting);
    assert.equal(await store.setOwnedAtmosphere(one!.id, 'one', null), true);
    assert.equal((await store.getArtistWithPublicPieces('one'))?.artist.atmosphere ?? null, null);
  } finally {
    await pool.end();
    await admin.query('DROP SCHEMA ' + schema + ' CASCADE');
    await admin.end();
  }
});
