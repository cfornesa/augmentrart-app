import assert from 'node:assert/strict';
import test from 'node:test';
import { Pool } from 'pg';
import { setupDatabase } from '../src/server/db/setup.js';
import { PostgresStore } from '../src/server/db/store.js';
import { PostgresEditorStore } from '../src/server/db/editorStore.js';

const databaseUrl = process.env.DATABASE_URL;

test('editor version graph appends, restores, undoes, soft-deletes and serializes concurrent saves', {
  skip: !databaseUrl && 'DATABASE_URL is unset',
}, async () => {
  const schema = `editor_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: databaseUrl! });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(databaseUrl!); scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await setupDatabase(scoped.toString());
    assert.equal((await new PostgresStore(pool).listPublicPieces(20, 0)).total, 6);
    const artist = await pool.query<{ id: number }>("INSERT INTO artists (slug, name) VALUES ('editor-artist', 'Editor Artist') RETURNING id");
    const piece = await pool.query<{ id: number; version_id: number }>(
      `WITH p AS (INSERT INTO pieces (slug, artist_id, title, status) VALUES ('editor-piece', $1, 'Editor piece', 'draft') RETURNING id)
       INSERT INTO piece_versions (piece_id, version_number, html_code, css_code, generated_code)
       SELECT id, 1, 'old html', 'old css', 'old js' FROM p RETURNING id AS version_id, piece_id AS id`, [artist.rows[0]!.id],
    );
    await pool.query('UPDATE pieces SET current_version_id = $1 WHERE id = $2', [piece.rows[0]!.version_id, piece.rows[0]!.id]);
    const store = new PostgresEditorStore(pool);
    const initial = await store.read(artist.rows[0]!.id, 'editor-piece'); assert.ok(initial);
    await pool.query("INSERT INTO pieces (slug, artist_id, title, status) VALUES ('other-piece', $1, 'Taken name', 'draft')", [artist.rows[0]!.id]);
    await assert.rejects(store.rename(artist.rows[0]!.id, 'editor-piece', ' taken NAME '), /duplicate_title/);
    assert.equal((await store.read(artist.rows[0]!.id, 'editor-piece'))?.piece.title, 'Editor piece');
    const saved = await store.save(artist.rows[0]!.id, 'editor-piece', initial.version.id, { htmlCode: 'new html', cssCode: 'new css', generatedCode: 'new js' }, { prompt: 'change the greeting', vendor: 'mistral', model: 'mistral-small-latest' });
    assert.notEqual(saved, 'not_found'); assert.notEqual(saved, 'stale');
    if (typeof saved === 'string') throw new Error(saved);
    assert.equal(saved.version.versionNumber, 2);
    assert.equal(saved.versions.find((item) => item.id === saved.version.id)?.parentVersionId, initial.version.id);
    assert.deepEqual((await pool.query('SELECT parent_version_id, prompt, vendor, model FROM piece_versions WHERE id = $1', [saved.version.id])).rows[0], {
      parent_version_id: initial.version.id, prompt: 'change the greeting', vendor: 'mistral', model: 'mistral-small-latest',
    });
    assert.deepEqual((await pool.query('SELECT html_code, css_code, generated_code FROM piece_versions WHERE id = $1', [initial.version.id])).rows[0], {
      html_code: 'old html', css_code: 'old css', generated_code: 'old js',
    });
    const concurrent = await Promise.all([
      store.save(artist.rows[0]!.id, 'editor-piece', saved.version.id, { htmlCode: 'a', cssCode: '', generatedCode: '' }),
      store.save(artist.rows[0]!.id, 'editor-piece', saved.version.id, { htmlCode: 'b', cssCode: '', generatedCode: '' }),
    ]);
    assert.equal(concurrent.filter((item) => item === 'stale').length, 1);
    const winner = concurrent.find((item) => item !== 'stale'); assert.ok(winner && typeof winner !== 'string');
    assert.equal(winner.version.versionNumber, 3);
    assert.deepEqual((await pool.query('SELECT prompt, vendor, model FROM piece_versions WHERE id = $1', [winner.version.id])).rows[0], {
      prompt: null, vendor: null, model: null,
    });
    const restored = await store.restore(artist.rows[0]!.id, 'editor-piece', initial.version.id);
    assert.ok(typeof restored !== 'string');
    assert.equal(restored.version.versionNumber, 4);
    assert.equal(restored.versions.find((item) => item.id === restored.version.id)?.parentVersionId, winner.version.id);
    assert.deepEqual([restored.version.htmlCode, restored.version.cssCode, restored.version.generatedCode], ['old html', 'old css', 'old js']);
    const undone = await store.undo(artist.rows[0]!.id, 'editor-piece');
    assert.ok(typeof undone !== 'string'); assert.equal(undone.version.id, winner.version.id);
    const child = await store.save(artist.rows[0]!.id, 'editor-piece', winner.version.id, { htmlCode: 'child', cssCode: '', generatedCode: '' });
    assert.ok(typeof child !== 'string');
    assert.equal(await store.softDeleteVersion(artist.rows[0]!.id, 'editor-piece', winner.version.id), true);
    const afterDelete = await store.read(artist.rows[0]!.id, 'editor-piece'); assert.ok(afterDelete);
    assert.equal(afterDelete.versions.some((item) => item.id === winner.version.id), false);
    assert.equal(afterDelete.versions.find((item) => item.id === afterDelete.version.id)?.parentVersionId, winner.version.id);
    const skipped = await store.undo(artist.rows[0]!.id, 'editor-piece');
    assert.ok(typeof skipped !== 'string'); assert.equal(skipped.version.id, saved.version.id);
    assert.equal(await store.softDeleteVersion(artist.rows[0]!.id, 'editor-piece', skipped.version.id), 'current_version');
    const beforeRun = await store.read(artist.rows[0]!.id, 'editor-piece'); assert.ok(beforeRun);
    const provenance = { prompt: 'AI change', vendor: 'test', model: 'test', completedRun: { id: -1 } };
    const code = { htmlCode: 'AI result', cssCode: '', generatedCode: '' };
    await assert.rejects(store.save(artist.rows[0]!.id, 'editor-piece', beforeRun.version.id, code, provenance), /ai_run_not_running/);
    assert.equal((await store.read(artist.rows[0]!.id, 'editor-piece'))?.version.id, beforeRun.version.id);
    const run = await pool.query<{ id: number }>("INSERT INTO ai_runs (artist_id, kind, status, model) VALUES ($1, 'edit', 'running', 'test') RETURNING id", [artist.rows[0]!.id]);
    const completed = await store.save(artist.rows[0]!.id, 'editor-piece', beforeRun.version.id, code,
      { ...provenance, completedRun: { id: run.rows[0]!.id, inputTokens: 12, outputTokens: 34 } });
    assert.ok(typeof completed !== 'string');
    assert.deepEqual((await pool.query('SELECT status, input_tokens, output_tokens FROM ai_runs WHERE id = $1', [run.rows[0]!.id])).rows[0],
      { status: 'done', input_tokens: 12, output_tokens: 34 });
  } finally {
    await pool.end(); await admin.query(`DROP SCHEMA ${schema} CASCADE`); await admin.end();
  }
});
