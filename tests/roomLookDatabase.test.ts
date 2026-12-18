import assert from 'node:assert/strict';
import test from 'node:test';
import { Pool } from 'pg';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresAdminStore } from '../src/server/db/adminStore.js';
import { ROOM_LOOK_DEFAULTS, type RoomLook } from '../src/core/roomLook.js';

const url = process.env.DATABASE_URL;
test('room look migration is repeatable and the singleton persists', { skip: !url }, async () => {
  await migrateDatabase(url);
  await migrateDatabase(url);
  const pool = new Pool({ connectionString: url });
  try {
    const store = new PostgresAdminStore(pool);
    assert.deepEqual(await store.getRoomLook(), ROOM_LOOK_DEFAULTS);
    const look: RoomLook = { wall: '#ffffff', floor: '#123456', ceiling: '#000000', frame: 'dark' };
    await store.saveRoomLook(look);
    assert.deepEqual(await store.getRoomLook(), look);
    const rows = await pool.query('SELECT count(*)::int AS count FROM platform_room_look');
    assert.equal(rows.rows[0].count, 1);
  } finally { await pool.end(); }
});
