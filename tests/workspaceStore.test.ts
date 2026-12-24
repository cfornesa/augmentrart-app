import assert from 'node:assert/strict';
import test from 'node:test';
import { Pool } from 'pg';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresStore } from '../src/server/db/store.js';
import { PostgresWorkspaceStore } from '../src/server/db/workspaceStore.js';
import { templates } from '../src/core/templates/index.js';

const databaseUrl = process.env.DATABASE_URL;

test('workspace store creates unique drafts concurrently and soft-deletes without removing rows', {
  skip: !databaseUrl && 'DATABASE_URL is unset',
}, async () => {
  const schema = `workspace_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: databaseUrl! });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(databaseUrl!);
  scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await migrateDatabase(scoped.toString());
    const artist = await pool.query<{ id: number }>("INSERT INTO artists (slug, name) VALUES ('workspace-artist', 'Workspace Artist') RETURNING id");
    const artistId = artist.rows[0]!.id;
    const store = new PostgresWorkspaceStore(pool);
    const typed = await store.createDraft(artistId, 'Typed title');
    await assert.rejects(store.createDraft(artistId, ' typed TITLE ', undefined, undefined, true), /duplicate_title/);
    const otherArtist = await pool.query<{ id: number }>("INSERT INTO artists (slug, name) VALUES ('workspace-other', 'Other') RETURNING id");
    await store.createDraft(otherArtist.rows[0]!.id, 'Typed title', undefined, undefined, true);
    const deletedTitle = await store.createDraft(artistId, 'Deleted title');
    assert.equal(await store.softDeleteOwnPiece(artistId, deletedTitle.slug), true);
    assert.ok(await store.createDraft(artistId, 'Deleted title', undefined, undefined, true));
    const sequentialOne = await store.createDraft(artistId, 'Repeated title');
    const sequentialTwo = await store.createDraft(artistId, 'Repeated title');
    assert.notEqual(sequentialOne.slug, sequentialTwo.slug);
    await store.createDraft(artistId, 'AI provenance');
    const generated = await store.createDraft(artistId, 'AI provenance', undefined, {
      code: { htmlCode: '<main>Generated</main>', cssCode: 'main { color: blue }', generatedCode: 'window.generated = true;' },
      provenance: { prompt: 'Make a blue world', vendor: 'mistral', model: 'mistral-small-latest' },
    });
    assert.equal(generated.slug, 'ai-provenance-2');
    const generatedVersion = await pool.query<{ version_number: number; html_code: string; css_code: string; generated_code: string; prompt: string; vendor: string; model: string }>(
      `SELECT v.version_number, v.html_code, v.css_code, v.generated_code, v.prompt, v.vendor, v.model
       FROM pieces p JOIN piece_versions v ON v.piece_id = p.id AND v.version_number = 1 WHERE p.slug = $1`, [generated.slug],
    );
    assert.deepEqual(generatedVersion.rows[0], {
      version_number: 1, html_code: '<main>Generated</main>', css_code: 'main { color: blue }',
      generated_code: 'window.generated = true;', prompt: 'Make a blue world', vendor: 'mistral', model: 'mistral-small-latest',
    });
    assert.equal(await new PostgresStore(pool).getPublicPieceBySlug(generated.slug), null);
    const [first, second] = await Promise.all([
      store.createDraft(artistId, 'Same title'), store.createDraft(artistId, 'Same title'),
    ]);
    assert.notEqual(first.slug, second.slug);
    const pieces = await store.listOwnPieces(artistId);
    assert.deepEqual(new Set(pieces.map((piece) => piece.slug)), new Set([
      typed.slug, 'deleted-title-2', sequentialOne.slug, sequentialTwo.slug, 'ai-provenance', generated.slug, first.slug, second.slug,
    ]));
    const versions = await pool.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM piece_versions v JOIN pieces p ON p.id = v.piece_id WHERE p.artist_id = $1', [artistId],
    );
    assert.equal(versions.rows[0]!.count, 9);
    for (const template of templates) {
      const created = await store.createDraft(artistId, `${template.label} draft`, template.id);
      const saved = await pool.query<{ library: string | null; html_code: string; css_code: string; generated_code: string }>(
        `SELECT p.library, v.html_code, v.css_code, v.generated_code FROM pieces p
         JOIN piece_versions v ON v.piece_id = p.id WHERE p.slug = $1`, [created.slug],
      );
      assert.deepEqual(saved.rows[0], {
        library: template.library, html_code: template.htmlCode, css_code: template.cssCode, generated_code: template.generatedCode,
      });
    }
    assert.equal(await store.softDeleteOwnPiece(artistId, first.slug), true);
    assert.equal((await pool.query('SELECT id FROM pieces WHERE slug = $1 AND deleted_at IS NOT NULL', [first.slug])).rowCount, 1);
    assert.equal((await store.listOwnPieces(artistId)).some((piece) => piece.slug === first.slug), false);

    const publicStore = new PostgresStore(pool);
    assert.equal(await publicStore.getPublicPieceBySlug(second.slug), null);
    await pool.query("UPDATE pieces SET status = 'active' WHERE slug = $1", [second.slug]);
    assert.notEqual(await publicStore.getPublicPieceBySlug(second.slug), null);
    assert.equal(await store.softDeleteOwnPiece(artistId, second.slug), true);
    assert.equal(await publicStore.getPublicPieceBySlug(second.slug), null);
  } finally {
    await pool.end();
    await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
});
