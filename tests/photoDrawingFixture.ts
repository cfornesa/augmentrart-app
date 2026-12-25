import { Pool } from 'pg';
import { photoPiece } from '../src/core/photoPiece.js';

export const drawingFixtureSlug = 'photo-drawing-fixture';

// Separate schemas keep the public fixture stable while route tests change its visibility.
export async function withDrawingSchema<T>(url: string, run: (scoped: string, pool: Pool) => Promise<T>): Promise<T> {
  const schema = `drawing_fixture_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: url });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(url);
  scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  try { return await run(scoped.toString(), pool); }
  finally {
    await pool.end();
    await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
}

export async function seedDrawingFixture(pool: Pool) {
  const owner = (await pool.query<{id:number}>("INSERT INTO artists (slug,name) VALUES ('drawing-fixture-owner','Photo owner') RETURNING id")).rows[0]!.id;
  const file = '1'.repeat(32), second = '2'.repeat(32);
  for (const id of [file, second]) await pool.query(
    "INSERT INTO files (id,artist_id,object_name,role,content_type,size_bytes,original_name,title,alt_text,confirmed_at) VALUES ($1,$2,$3,'image','image/png',10,'photo.png','Photo','Photo',NOW())", [id,owner,'uploads/' + id]);
  const piece = (await pool.query<{id:number}>(
    "INSERT INTO pieces (slug,artist_id,title,status,created_at,updated_at) VALUES ($1,$2,'Drawing','active','2000-01-01Z','2000-01-01Z') RETURNING id",
    [drawingFixtureSlug,owner])).rows[0]!.id;
  const code = photoPiece(file, 'Photo').code.htmlCode;
  const version = (await pool.query<{id:number}>('INSERT INTO piece_versions (piece_id,version_number,html_code) VALUES ($1,1,$2) RETURNING id',[piece,code])).rows[0]!.id;
  await pool.query('UPDATE pieces SET current_version_id=$1 WHERE id=$2',[version,piece]);
  return {owner, file, second, piece, code, version, slug: drawingFixtureSlug};
}
