import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';

const defaultMigrationsDirectory = new URL('./migrations/', import.meta.url);

export async function migrateDatabase(
  databaseUrl = process.env.DATABASE_URL,
  migrationsDirectory: URL | string = defaultMigrationsDirectory,
): Promise<void> {
  if (!databaseUrl) throw new Error('DATABASE_URL is required to run migrations');

  const directory = typeof migrationsDirectory === 'string' ? migrationsDirectory : fileURLToPath(migrationsDirectory);
  const files = (await readdir(directory))
    .filter((name) => /^\d{4}_[a-z0-9_]+\.sql$/.test(name))
    .sort();
  const pool = new Pool({ connectionString: databaseUrl });
  const client = await pool.connect();
  let locked = false;

  try {
    await client.query("SELECT pg_advisory_lock(hashtext('augmentrart schema and seed setup'))");
    locked = true;
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    for (const file of files) {
      const alreadyApplied = await client.query('SELECT 1 FROM schema_migrations WHERE version = $1', [file]);
      if (alreadyApplied.rowCount) continue;

      const sql = await readFile(`${directory}/${file}`, 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    if (locked) await client.query("SELECT pg_advisory_unlock(hashtext('augmentrart schema and seed setup'))");
    client.release();
    await pool.end();
  }
}
