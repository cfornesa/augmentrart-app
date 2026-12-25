import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import express from 'express';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { Pool } from 'pg';
import { unzipSync, strFromU8 } from 'fflate';
import { PostgresDownloadStore } from '../src/server/db/downloadStore.js';
import { inlinePieceMedia, referencedFileIds } from '../src/core/pieceDownload.js';
import { escapeHtml } from '../src/core/pieceDocument.js';
import { insertModel, insertPicture } from '../src/core/pieceInsert.js';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresEditorStore } from '../src/server/db/editorStore.js';
import { PostgresFileStore } from '../src/server/db/fileStore.js';
import type { OwnerLookup } from '../src/server/db/ownerLookup.js';
import { createDownloadRoutes } from '../src/server/features/download/routes.js';
import { DiskFileStorage } from '../src/server/storage/diskStorage.js';
import { cubeGlbBytes, pngBytes } from './fixtures/uploadBytes.js';

const databaseUrl = process.env.DATABASE_URL;
const modelScriptPath = new URL('../node_modules/@google/model-viewer/dist/model-viewer-umd.min.js', import.meta.url).pathname;

test('media swap fills only listed files at app-relative addresses', () => {
  const own = 'a'.repeat(32);
  const foreign = 'b'.repeat(32);
  const code = {
    htmlCode: `<img src="/files/${own}"><img src='/files/${foreign}'><a href="https://elsewhere.test/files/${own}">x</a>`,
    cssCode: `a{background:url(/files/${own}?v=1)}`,
    generatedCode: `load('/files/${own}'); load('/files/${own}c')`,
  };
  const filled = inlinePieceMedia(code, new Map([[own, { contentType: 'image/png', base64: 'QUJD' }]]));
  assert.equal(filled.htmlCode, `<img src="data:image/png;base64,QUJD"><img src='/files/${foreign}'><a href="https://elsewhere.test/files/${own}">x</a>`);
  assert.equal(filled.cssCode, 'a{background:url(data:image/png;base64,QUJD)}');
  assert.equal(filled.generatedCode, `load('data:image/png;base64,QUJD'); load('/files/${own}c')`);
  assert.deepEqual([...referencedFileIds(code)].sort(), [own, foreign]);
});

test('media swap puts the model script inside without expanding replacement patterns', () => {
  const code = { htmlCode: '<script src="/vendor/model-viewer.min.js"></script>\n<p></p>', cssCode: '', generatedCode: '' };
  assert.equal(inlinePieceMedia(code, new Map(), 'a="$&</script>"').htmlCode, '<script>a="$&<\\/script>"</script>\n<p></p>');
});

test('only the owner downloads published permitted pieces with own live media inside', {
  skip: !databaseUrl && 'DATABASE_URL is unset',
}, async () => {
  const schema = `download_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: databaseUrl! });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(databaseUrl!); scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  const directory = await mkdtemp(join(tmpdir(), 'download-test-'));
  let instance: import('node:http').Server | undefined;
  try {
    await migrateDatabase(scoped.toString());
    const artists = await pool.query<{ id: number }>("INSERT INTO artists (slug, name) VALUES ('down-one', 'One'), ('down-two', 'Two') RETURNING id");
    const [owner, other] = [artists.rows[0]!.id, artists.rows[1]!.id];
    const fileStore = new PostgresFileStore(pool);
    const storage = new DiskFileStorage(directory);
    async function upload(id: string, artistId: number, role: 'image' | 'model', bytes: Buffer, imageType: 'image/png' | 'image/gif' | 'image/webp' = 'image/png') {
      const objectName = `uploads/${artistId}/${id}`;
      await storage.put(objectName, bytes);
      await fileStore.insert({ id, artistId, objectName, role, contentType: role === 'image' ? imageType : 'model/gltf-binary', sizeBytes: bytes.length, originalName: 'file' });
    }
    const [picture, model, foreign, gone] = ['1', '2', '3', '4'].map((digit) => digit.repeat(32)) as [string, string, string, string];
    const picturePixels = pngBytes(40);
    const foreignPixels = Buffer.concat([pngBytes(), Buffer.from('foreign artist bytes')]);
    const gonePixels = Buffer.concat([pngBytes(), Buffer.from('deleted file bytes')]);
    await upload(picture, owner, 'image', picturePixels);
    await upload(model, owner, 'model', cubeGlbBytes());
    await upload(foreign, other, 'image', foreignPixels);
    const gif = '5'.repeat(32), webp = '6'.repeat(32);
    await upload(gif, owner, 'image', Buffer.from('GIF89a'), 'image/gif');
    await upload(webp, owner, 'image', Buffer.from('RIFF0000WEBPVP8X'), 'image/webp');
    await upload(gone, owner, 'image', gonePixels);
    await fileStore.softDelete(gone, owner);
    await pool.query(`INSERT INTO files (id, artist_id, object_name, role, content_type, size_bytes, original_name, created_at)
      SELECT md5('newer-download-' || n), $1, 'uploads/newer/' || n, 'image', 'image/png', 1, 'newer-' || n,
        NOW() + n * interval '1 second' FROM generate_series(1, 501) n`, [owner]);
    assert.ok(!(await fileStore.listLibrary(owner, {})).files.some(file => file.id === picture));

    let code = { htmlCode: '<h1>Mine</h1>', cssCode: 'h1{color:red}', generatedCode: 'window.ready = 1;' };
    code = insertModel(insertPicture(code, { id: picture, name: 'p' }), { id: model, name: 'm' });
    code.htmlCode += `\n<img src="/files/${gif}"><img src="/files/${webp}"><img src="/files/${foreign}"><img src="/files/${gone}">`;
    async function addPiece(slug: string, status: string, deleted = false) {
      const piece = await pool.query<{ id: number }>('INSERT INTO pieces (slug, artist_id, title, status, deleted_at) VALUES ($1,$2,$1,$3,$4) RETURNING id', [slug, owner, status, deleted ? new Date() : null]);
      const version = await pool.query<{ id: number }>('INSERT INTO piece_versions (piece_id, version_number, html_code, css_code, generated_code) VALUES ($1,1,$2,$3,$4) RETURNING id', [piece.rows[0]!.id, code.htmlCode, code.cssCode, code.generatedCode]);
      await pool.query('UPDATE pieces SET current_version_id = $1 WHERE id = $2', [version.rows[0]!.id, piece.rows[0]!.id]);
    }
    await addPiece('a-draft', 'draft');
    await addPiece('a-published', 'active');
    await addPiece('an-archived', 'archived');
    await addPiece('disabled', 'active');
    await pool.query(`UPDATE piece_versions SET html_code = html_code || '<div id="augmentrart-settings" data-download="off"></div>' WHERE piece_id = (SELECT id FROM pieces WHERE slug = 'disabled')`);
    await addPiece('a-deleted', 'active', true);
    const mediaCode = code;
    code = { htmlCode: '<main><h1>Plain</h1></main>', cssCode: 'h1{color:red}', generatedCode: 'window.ready = 1;' };
    await addPiece('plain', 'active');
    code = mediaCode;

    const lookup: OwnerLookup = { async findArtistByClerkUserId(id) { return id === 'owner' ? { id: owner, deleted: false } : id === 'other' ? { id: other, deleted: false } : null; } };
    const app = express();
    app.use('/api', createDownloadRoutes({ pieces: new PostgresEditorStore(pool), downloads: new PostgresDownloadStore(pool), files: fileStore, storage, modelScriptPath }, {
      lookup, configured: true,
      readUserId: (request) => (request as express.Request).headers.authorization?.slice(7) || null,
    }));
    app.use('/broken', createDownloadRoutes({ pieces: new PostgresEditorStore(pool), files: fileStore, storage, modelScriptPath: join(directory, 'missing.js') }, {
      lookup, configured: true,
      readUserId: (request) => (request as express.Request).headers.authorization?.slice(7) || null,
    }));
    instance = app.listen(0, '127.0.0.1'); await once(instance, 'listening');
    const url = `http://127.0.0.1:${(instance.address() as AddressInfo).port}/api/download/pieces`;
    const get = (slug: string, user?: string) => fetch(`${url}/${slug}`, user ? { headers: { authorization: `Bearer ${user}` } } : {});

    const missingScript = await fetch(url.replace('/api/', '/broken/') + '/a-published', { headers: { authorization: 'Bearer owner' } });
    assert.equal(missingScript.status, 503);
    assert.deepEqual(await missingScript.json(), { error: 'storage_unavailable' });

    for (const slug of ['a-draft', 'an-archived', 'disabled']) {
      const refused = await get(slug, 'owner');
      assert.equal(refused.status, 403);
      assert.deepEqual(await refused.json(), { error: 'download_disabled' });
    }
    for (const slug of ['a-published']) {
      const response = await get(slug, 'owner');
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('content-disposition'), `attachment; filename=${slug}.zip`);
      assert.equal(response.headers.get('content-type'), 'application/zip');
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(response.headers.get('cache-control'), 'private, no-store');
      const zip = unzipSync(new Uint8Array(await response.arrayBuffer()));
      const body = strFromU8(zip[slug + '.html']!);
      for (const part of ['<h1>Mine</h1>', 'h1{color:red}', 'window.ready = 1;']) assert.ok(body.includes(escapeHtml(part)));
      assert.deepEqual(Buffer.from(zip['assets/media/' + picture + '.png']!), picturePixels);
      assert.deepEqual(Buffer.from(zip['assets/media/' + model + '.glb']!), cubeGlbBytes());
      assert.ok(body.includes('assets/media/' + picture + '.png'));
      assert.deepEqual(Buffer.from(zip['assets/media/' + gif + '.gif']!), Buffer.from('GIF89a'));
      assert.deepEqual(Buffer.from(zip['assets/media/' + webp + '.webp']!), Buffer.from('RIFF0000WEBPVP8X'));
      assert.ok(body.includes('assets/media/' + gif + '.gif'));
      assert.ok(body.includes('assets/media/' + webp + '.webp'));
      assert.ok(!body.includes('i.replit.com'));
      assert.ok(body.includes(escapeHtml(`src="/files/${foreign}"`)));
      assert.ok(body.includes(escapeHtml(`src="/files/${gone}"`)));
      assert.ok(!zip['assets/media/' + foreign + '.png']);
      assert.ok(!zip['assets/media/' + gone + '.png']);
    }
    const replacement = Buffer.concat([pngBytes(), Buffer.from('replacement')]);
    await storage.put('uploads/replacement', replacement);
    await fileStore.replaceContent(picture, owner, { objectName: 'uploads/replacement',
      contentType: 'image/png', sizeBytes: replacement.length, originalName: 'replacement.png' });
    const replaced = await get('a-published', 'owner');
    const replacedZip = unzipSync(new Uint8Array(await replaced.arrayBuffer()));
    assert.deepEqual(Buffer.from(replacedZip['assets/media/' + picture + '.png']!), replacement);
    const headers = { authorization: 'Bearer owner' };
    for (const features of ['', 'instruments,camera,hand%20movements']) {
      const single = await fetch(url + '/plain?view=immersive&features=' + features, { headers });
      const wall = await fetch(url.replace('/pieces', '/wall.zip') + '?features=' + features, { headers });
      assert.equal(single.status, 200);
      assert.equal(wall.status, 200);
      const zip = unzipSync(new Uint8Array(await single.arrayBuffer()));
      const entry = unzipSync(new Uint8Array(await wall.arrayBuffer()))['pieces/plain.html'];
      assert.ok(entry);
      assert.match(strFromU8(zip['plain.html']!), /sandbox="allow-scripts"/);
      assert.ok(!strFromU8(zip['plain.html']!).includes('i.replit.com'));
      assert.ok(!strFromU8(entry).includes('i.replit.com'));
    }
    const unbound = await fetch(url + '/a-published?instruments=on', { headers: { authorization: 'Bearer owner' } });
    assert.equal(unbound.status, 400);
    assert.deepEqual(await unbound.json(), { error: 'no_instrument_binding' });
    const optInSignedOut = await fetch(url + '/a-published?instruments=on');
    assert.equal(optInSignedOut.status, 401);
    const signedOut = await get('a-published');
    assert.equal(signedOut.status, 401); assert.deepEqual(await signedOut.json(), { error: 'unauthorized' });
    for (const [slug, user] of [['a-published', 'other'], ['a-draft', 'other'], ['a-deleted', 'owner'], ['missing', 'owner']] as const) {
      const response = await get(slug, user);
      assert.equal(response.status, 404); assert.deepEqual(await response.json(), { error: 'not_found' });
    }
  } finally {
    if (instance) { instance.close(); await once(instance, 'close'); }
    await rm(directory, { recursive: true, force: true });
    await pool.end();
    await admin.query(`DROP SCHEMA ${schema} CASCADE`);
    await admin.end();
  }
});

test('portable controls and contents match the source and exclude site-only actions', async () => {
  const { buildPieceDownload, downloadContents, downloadControls, pieceControls } = await import('../src/core/pieceDownload.js');
  const code = { htmlCode: '<script src="https://cdn.example/three.js"></script><p>Art</p>', cssCode: '', generatedCode: '' };
  for (const view of ['regular', 'standalone', 'gallery', 'world'] as const) {
    const controls = downloadControls(view);
    assert.deepEqual(controls, pieceControls(view).filter(c => !['open', 'vr', 'download', 'love'].includes(c)));
    const page = buildPieceDownload({ title: '<Art>', version: code, view, pieceUrl: 'https://example.com/piece/art' });
    assert.ok(page.includes('sandbox="allow-scripts"'));
    assert.ok(page.includes('https://example.com/piece/art'));
    assert.ok(page.includes('https://cdn.example/three.js'));
    assert.ok(page.includes('no Love or immersive room'));
    assert.equal(page.includes('>Download<'), false);
    assert.equal(page.includes('>Open on its own'), false);
    assert.equal(page.includes('id="reset"'), view === 'gallery' || view === 'world');
    assert.ok(page.includes('>Fullscreen<'));
    assert.ok(page.includes('>Take screenshot<'));
  }
  assert.match(downloadContents({ htmlCode: '', cssCode: '', generatedCode: '' }), /No external library addresses/);
});
