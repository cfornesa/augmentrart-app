import assert from 'node:assert/strict';
import test from 'node:test';
import { Pool } from 'pg';
import { SKY_DEFAULTS } from '../src/core/skyTheme.js';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresSkyThemeStore } from '../src/server/db/skyThemeStore.js';

const url = process.env.DATABASE_URL;
test('the sky theme is one row, and reset deletes it', { skip: !url }, async () => {
  await migrateDatabase(url);
  const pool = new Pool({ connectionString: url });
  try {
    const store = new PostgresSkyThemeStore(pool);
    const count = async () => (await pool.query('SELECT count(*)::int AS count FROM platform_sky_theme')).rows[0].count;
    assert.equal(await store.read(), undefined);
    await store.write(SKY_DEFAULTS);
    const next = { ...SKY_DEFAULTS, starCount: 80 };
    await store.write(next);
    assert.deepEqual(await store.read(), next);
    assert.equal(await count(), 1);
    await store.reset();
    assert.equal(await store.read(), undefined);
    assert.equal(await count(), 0);
  } finally { await pool.end(); }
});
