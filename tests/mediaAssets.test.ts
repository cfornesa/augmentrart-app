import { detailsFields } from '../src/core/mediaRules.js';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile, readdir } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import express from 'express';
import { Pool } from 'pg';
import { PostgresEditorStore } from '../src/server/db/editorStore.js';
import { PostgresFileStore } from '../src/server/db/fileStore.js';
import { PostgresPublishingStore } from '../src/server/db/publishingStore.js';
import { PostgresStore } from '../src/server/db/store.js';
import { PostgresWorkspaceStore } from '../src/server/db/workspaceStore.js';
import { createEditorRoutes } from '../src/server/features/editor/routes.js';
import { createRoutes } from '../src/server/routes.js';

const databaseUrl = process.env.DATABASE_URL;

test('migration preserves old versions and media references survive all version writes without public disclosure', {
  skip: !databaseUrl && 'DATABASE_URL is unset',
}, async () => {
  const schema = `media_assets_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: databaseUrl });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(databaseUrl!); scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  let server: ReturnType<express.Express['listen']> | undefined;
  try {
    const dir = new URL('../src/server/db/migrations/', import.meta.url);
    const migrations = (await readdir(dir)).filter(name => /^\d{4}_.*\.sql$/.test(name)).sort();
    for (const name of migrations.filter(name => !name.startsWith('0017'))) {
      await pool.query(await readFile(new URL(name, dir), 'utf8'));
    }
    const artists = await pool.query<{ id: number }>("INSERT INTO artists (slug, name) VALUES ('media-owner','Owner'), ('media-other','Other') RETURNING id");
    const [owner, other] = artists.rows.map(row => row.id);
    const piece = (await pool.query<{ id: number }>("INSERT INTO pieces (slug, artist_id, title, status) VALUES ('media-piece',$1,'Media piece','draft') RETURNING id", [owner])).rows[0]!;
    const old = (await pool.query<{ id: number }>('INSERT INTO piece_versions (piece_id, version_number, html_code) VALUES ($1,1,$2) RETURNING id', [piece.id, '<main>Old</main>'])).rows[0]!;
    await pool.query('UPDATE pieces SET current_version_id = $1 WHERE id = $2', [old.id, piece.id]);
    await pool.query(await readFile(new URL('0017_media_assets.sql', dir), 'utf8'));
    const editor = new PostgresEditorStore(pool);
    const files = new PostgresFileStore(pool);
    const publishing = new PostgresPublishingStore(pool);
    assert.deepEqual((await editor.read(owner!, 'media-piece'))?.version.mediaRefs, []);
    const makeFile = (letter: string, artistId: number, role: 'image' | 'audio' = 'image') => files.insert({
      id: letter.repeat(32), artistId, objectName: `media/${letter}`, role,
      contentType: role === 'image' ? 'image/webp' : 'audio/wav', sizeBytes: 10, originalName: letter,
    });
    const ready = await makeFile('a', owner!);
    const draft = await makeFile('b', owner!);
    const foreign = await makeFile('c', other!);
    const audio = await makeFile('d', owner!, 'audio');
    assert.equal(await files.updateDetails(ready.id, other!, 'No', '', 'No'), null);
    assert.equal(detailsFields({ title: 'No', description: '', altText: 'No' }, 'audio'), null);
    await files.updateDetails(foreign.id, other!, 'Other', '', 'Other image');
    await files.updateDetails(ready.id, owner!, 'First', '', 'First alt');
    const confirmed = await files.updateDetails(ready.id, owner!, 'Second', '', 'Second alt');
    assert.equal(confirmed?.title, 'Second'); assert.equal(confirmed?.altText, 'Second alt');
    assert.ok(confirmed?.confirmedAt);
    const code = { htmlCode: '<main>New</main>', cssCode: '', generatedCode: '' };
    const ref = { fileId: ready.id, intent: 'private intent', sortOrder: 0 };
    for (const id of [draft.id, foreign.id, audio.id]) {
      assert.equal(await editor.save(owner!, 'media-piece', old.id, code, undefined, [{ ...ref, fileId: id }]), 'invalid_media_refs');
    }
    const saved = await editor.save(owner!, 'media-piece', old.id, code, undefined, [ref]);
    assert.ok(typeof saved !== 'string'); assert.deepEqual(saved.version.mediaRefs, [ref]);
    const plain = await editor.save(owner!, 'media-piece', saved.version.id, code);
    assert.ok(typeof plain !== 'string'); assert.deepEqual(plain.version.mediaRefs, [ref]);
    const ai = await editor.save(owner!, 'media-piece', plain.version.id, code, { prompt: 'edit', vendor: 'test', model: 'test' });
    assert.ok(typeof ai !== 'string'); assert.deepEqual(ai.version.mediaRefs, [ref]);
    const restored = await editor.restore(owner!, 'media-piece', saved.version.id);
    assert.ok(typeof restored !== 'string'); assert.deepEqual(restored.version.mediaRefs, [ref]);
    assert.equal(await publishing.saveAndPublish(owner!, 'media-piece', restored.version.id, code) instanceof Object, true);
    const published = await editor.read(owner!, 'media-piece'); assert.ok(published);
    assert.deepEqual(published.version.mediaRefs, [ref]);
    assert.deepEqual((await files.listLibrary(owner!, { ids: [ready.id] })).files[0]?.usedIn.map(p => p.title), ['Media piece']);
    assert.equal((await files.findForServing(ready.id))?.isPublic, false);
    const app = express(); app.use(express.json());
    app.use('/api', createRoutes(new PostgresStore(pool)));
    app.use('/api', createEditorRoutes(editor, {
      configured: true, lookup: { async findArtistByClerkUserId() { return { id: owner!, deleted: false }; } }, readUserId: () => 'owner',
    }));
    server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const publicResponse = await fetch(`${base}/api/pieces/media-piece`);
    assert.equal(publicResponse.status, 200);
    const publicBody = await publicResponse.text();
    assert.ok(!publicBody.includes('mediaRefs') && !publicBody.includes('private intent') && !publicBody.includes(ready.id));
    const invalid = await fetch(`${base}/api/editor/pieces/media-piece/versions`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...code, baseVersionId: published.version.id, mediaRefs: null }),
    });
    assert.equal(invalid.status, 400);
    assert.equal(await files.softDelete(ready.id, owner!), true);
    const carried = await editor.save(owner!, 'media-piece', published.version.id, code, undefined, [ref]);
    assert.ok(typeof carried !== 'string'); assert.deepEqual(carried.version.mediaRefs, [ref]);
    const picture = await makeFile('f', owner!);
    await files.updateDetails(picture.id, owner!, 'Picture', '', 'A picture');
    const placedRef = { fileId: picture.id, intent: 'background', sortOrder: 0, placement: { layer: 'background' as const, fit: 'contain' as const } };
    const pictureCode = { ...code, htmlCode: `<div id="augmentrart-settings" data-click-placement="exact" hidden></div><img src="/files/${picture.id}">` };
    const tooLarge = await fetch(`${base}/api/editor/pieces/media-piece/versions`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...code, htmlCode: 'x'.repeat(100_000), baseVersionId: carried.version.id, mediaRefs: [placedRef] }),
    });
    assert.equal(tooLarge.status, 400);
    assert.deepEqual(await tooLarge.json(), { error: 'invalid', field: 'htmlCode' });
    const placed = await editor.save(owner!, 'media-piece', carried.version.id, pictureCode, undefined, [placedRef]);
    assert.ok(typeof placed !== 'string');
    assert.match(placed.version.htmlCode, /object-fit:contain/);
    await pool.query('UPDATE piece_versions SET thumbnail_file_id = $1 WHERE id = $2', [picture.id, placed.version.id]);
    const settings = await editor.save(owner!, 'media-piece', placed.version.id, {
      ...placed.version, htmlCode: placed.version.htmlCode.replace('data-click-placement="exact"', 'data-click-placement="top"'),
    });
    assert.ok(typeof settings !== 'string'); assert.equal(settings.version.thumbnailFileId, picture.id);
    const changed = await editor.save(owner!, 'media-piece', settings.version.id, settings.version, undefined, [{ ...placedRef, placement: { layer: 'over', x: 25, y: 75 } }]);
    assert.ok(typeof changed !== 'string');
    const undoPlacement = await editor.undo(owner!, 'media-piece');
    assert.ok(typeof undoPlacement !== 'string'); assert.deepEqual(undoPlacement.version.mediaRefs, [placedRef]);
    const restoredPlacement = await editor.restore(owner!, 'media-piece', changed.version.id);
    assert.ok(typeof restoredPlacement !== 'string'); assert.deepEqual(restoredPlacement.version.mediaRefs, changed.version.mediaRefs);
    const aiPlacement = await editor.save(owner!, 'media-piece', restoredPlacement.version.id, restoredPlacement.version, { prompt: 'edit', vendor: 'test', model: 'test' });
    assert.ok(typeof aiPlacement !== 'string'); assert.deepEqual(aiPlacement.version.mediaRefs, changed.version.mediaRefs);
    await publishing.saveAndPublish(owner!, 'media-piece', aiPlacement.version.id, aiPlacement.version);
    const publishedPlacement = await editor.read(owner!, 'media-piece');
    assert.deepEqual(publishedPlacement?.version.mediaRefs, changed.version.mediaRefs);
    assert.equal(publishedPlacement?.version.htmlCode, aiPlacement.version.htmlCode);
    const oldRestored = await editor.restore(owner!, 'media-piece', old.id);
    assert.ok(typeof oldRestored !== 'string'); assert.deepEqual(oldRestored.version.mediaRefs, []);
    assert.equal(await editor.save(owner!, 'media-piece', oldRestored.version.id, code, undefined, [ref]), 'invalid_media_refs');
    const model = await files.insert({ id: 'e'.repeat(32), artistId: owner!, objectName: 'media/model',
      role: 'model', contentType: 'model/gltf-binary', sizeBytes: 10, originalName: 'moon.glb' });
    await files.updateDetails(model.id, owner!, 'Moon', '', 'A moon');
    const modelRef = { fileId: model.id, intent: 'moon', sortOrder: 0 };
    const modelCode = { ...code, htmlCode: '<model-viewer></model-viewer>' };
    const refusal = await fetch(`${base}/api/editor/pieces/media-piece/versions`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...modelCode, baseVersionId: oldRestored.version.id, mediaRefs: [modelRef] }),
    });
    assert.equal(refusal.status, 422);
    assert.deepEqual(await refusal.json(), { error: 'media_incompatible', title: 'Moon', reason: 'piece_2d',
      message: 'Moon is a 3D model, and this piece is 2D. Set Piece kind to 3D, save, then add it.' });
    const unchanged = await editor.read(owner!, 'media-piece');
    assert.equal(unchanged?.version.id, oldRestored.version.id);
    const set3d = await editor.save(owner!, 'media-piece', oldRestored.version.id, {
      ...code, htmlCode: '<div id="augmentrart-settings" data-piece-kind="3d" hidden></div><main>New</main>',
    });
    assert.ok(typeof set3d !== 'string');
    const addedModel = await editor.save(owner!, 'media-piece', set3d.version.id, {
      ...modelCode, htmlCode: '<div id="augmentrart-settings" data-piece-kind="3d" hidden></div>' + modelCode.htmlCode,
    }, undefined, [modelRef]);
    assert.ok(typeof addedModel !== 'string');
    assert.deepEqual(addedModel.version.mediaRefs, [modelRef]);
    const carriedModel = await editor.save(owner!, 'media-piece', addedModel.version.id, code, undefined, [modelRef]);
    assert.ok(typeof carriedModel !== 'string');
    assert.deepEqual(carriedModel.version.mediaRefs, [modelRef]);
    const workspace = new PostgresWorkspaceStore(pool);
    const fresh = await workspace.createDraft(owner!, 'Fresh media draft');
    assert.deepEqual((await editor.read(owner!, fresh.slug))?.version.mediaRefs, []);
  } finally {
    if (server) { server.close(); await once(server, 'close'); }
    await pool.end(); await admin.query(`DROP SCHEMA ${schema} CASCADE`); await admin.end();
  }
});
