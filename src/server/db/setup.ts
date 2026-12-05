import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';
import { seedArtists, seedPieces } from './seedData.js';

export async function setupDatabase(databaseUrl = process.env.DATABASE_URL): Promise<void> {
  if (!databaseUrl) throw new Error('DATABASE_URL is required to set up the database');

  const pool = new Pool({ connectionString: databaseUrl });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT pg_advisory_xact_lock(hashtext('augmentrart schema and seed setup'))");
    const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
    await client.query(schema);

    for (const artist of seedArtists) {
      await client.query(
        'INSERT INTO artists (slug, name, bio) VALUES ($1, $2, $3) ON CONFLICT (slug) DO NOTHING',
        [artist.slug, artist.name, artist.bio],
      );
    }

    for (const piece of seedPieces) {
      const artist = await client.query<{ id: number }>('SELECT id FROM artists WHERE slug = $1', [piece.artistSlug]);
      if (!artist.rows[0]) throw new Error(`Seed artist not found: ${piece.artistSlug}`);

      const inserted = await client.query<{ id: number }>(
        `INSERT INTO pieces (slug, artist_id, title, description, status)
         VALUES ($1, $2, $3, $4, $5) ON CONFLICT (slug) DO NOTHING RETURNING id`,
        [piece.slug, artist.rows[0].id, piece.title, piece.description, piece.status],
      );
      const pieceId = inserted.rows[0]?.id;
      if (!pieceId) continue;

      const version = await client.query<{ id: number }>(
        `INSERT INTO piece_versions (piece_id, version_number, html_code, css_code, generated_code)
         VALUES ($1, 1, $2, $3, $4) RETURNING id`,
        [pieceId, piece.htmlCode, piece.cssCode, piece.generatedCode],
      );
      await client.query('UPDATE pieces SET current_version_id = $1 WHERE id = $2', [version.rows[0].id, pieceId]);
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  setupDatabase().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
