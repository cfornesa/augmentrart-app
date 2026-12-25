import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import express from 'express';
import { Pool } from 'pg';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresStore } from '../src/server/db/store.js';
import { PostgresThumbnailStore } from '../src/server/db/thumbnailStore.js';
import { PostgresEditorStore } from '../src/server/db/editorStore.js';
import { PostgresFileStore } from '../src/server/db/fileStore.js';
import { createThumbnailRoutes, validThumbnail } from '../src/server/features/thumbnails/routes.js';
import type { FileStorage } from '../src/server/storage/fileStorage.js';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aH0sAAAAASUVORK5CYII=', 'base64');

test('thumbnail validation accepts bounded PNG and rejects other bodies and dimensions', () => {
  assert.equal(validThumbnail(png), true);
  assert.equal(validThumbnail(Buffer.from('not an image')), false);
  const large = Buffer.from(png); large.writeUInt32BE(641, 16);
  assert.equal(validThumbnail(large), false);
  assert.equal(validThumbnail(png.subarray(0, 20)), false);
});

test('thumbnail references, ownership, serving, listing and repeat migration', {
  skip: !process.env.DATABASE_URL && 'DATABASE_URL is unset',
}, async () => {
  const url = process.env.DATABASE_URL!;
  const schema = `thumb_test_${process.pid}_${Math.random().toString(36).slice(2)}`;
  const admin = new Pool({ connectionString: url });
  await admin.query(`CREATE SCHEMA ${schema}`);
  const scoped = new URL(url); scoped.searchParams.set('options', `-c search_path=${schema}`);
  const pool = new Pool({ connectionString: scoped.toString() });
  try {
    await migrateDatabase(scoped.toString());
    const migration = await readFile(new URL('../src/server/db/migrations/0013_thumbnails.sql', import.meta.url), 'utf8');
    await pool.query(migration); await pool.query(migration);
    const artists = await pool.query<{ id: number }>("INSERT INTO artists(slug,name) VALUES ('one','One'),('two','Two') RETURNING id");
    const owner = artists.rows[0]!.id, other = artists.rows[1]!.id;
    const p = await pool.query<{ id: number }>("INSERT INTO pieces(slug,artist_id,title,status) VALUES ('test', $1,'Test','active') RETURNING id", [owner]);
    const v = await pool.query<{ id: number }>("INSERT INTO piece_versions(piece_id,version_number,html_code) VALUES ($1,1,'<canvas></canvas>') RETURNING id", [p.rows[0]!.id]);
    const id = v.rows[0]!.id;
    await pool.query('UPDATE pieces SET current_version_id=$1 WHERE id=$2', [id, p.rows[0]!.id]);
    const thumbs = new PostgresThumbnailStore(pool), editor = new PostgresEditorStore(pool), files = new PostgresFileStore(pool);
    const storage = { async put() {}, async remove() {} } as unknown as FileStorage;
    const app = express();
    app.use(createThumbnailRoutes(thumbs, storage, {
      configured: true, readUserId: request => (request as express.Request).get('x-user') ?? null,
      lookup: { async findArtistByClerkUserId(user) { return { id: user === 'one' ? owner : other, deleted: false }; } },
    }, 'admin', 'secret'));
    const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
    try {
      const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api-does-not-exist`.replace('/api-does-not-exist', '');
      const post = (user: string, body: Buffer) => fetch(`${base}/thumbnails/${id}`, { method: 'POST', headers: { 'x-user': user, 'content-type': 'image/png' }, body: new Uint8Array(body) });
      assert.equal((await post('two', png)).status, 404);
      assert.equal((await post('one', Buffer.from('bad'))).status, 415);
      const response = await post('one', png); assert.equal(response.status, 201);
      const file = (await response.json() as { id: string }).id;
      assert.equal((await post('one', png)).status, 409);
      assert.equal((await files.findForServing(file))?.isPublic, true);
      const publicStore = new PostgresStore(pool);
      assert.equal((await publicStore.listPublicPieces(10, 0)).pieces[0]?.thumbnailUrl, `/files/${file}`);
      assert.equal((await publicStore.getArtistWithPublicPieces('one'))?.pieces[0]?.thumbnailUrl, `/files/${file}`);
      assert.deepEqual((await files.listLibrary(owner, {})).files, []);
      const saved = await editor.save(owner, 'test', id, { htmlCode: 'new', cssCode: '', generatedCode: '' });
      assert.ok(typeof saved !== 'string'); assert.equal(saved.version.thumbnailFileId, null);
      assert.equal((await files.findForServing(file))?.isPublic, false);
      assert.equal((await publicStore.listPublicPieces(10, 0)).pieces[0]?.thumbnailUrl, null);
      assert.equal((await publicStore.getArtistWithPublicPieces('one'))?.pieces[0]?.thumbnailUrl, null);
      const undo = await editor.undo(owner, 'test'); assert.ok(typeof undo !== 'string'); assert.equal(undo.version.thumbnailFileId, file);
      const restore = await editor.restore(owner, 'test', id); assert.ok(typeof restore !== 'string'); assert.equal(restore.version.thumbnailFileId, file);
      assert.equal((await files.findForServing(file))?.isPublic, true);
      await pool.query("UPDATE pieces SET status='draft' WHERE id=$1", [p.rows[0]!.id]);
      assert.equal((await files.findForServing(file))?.isPublic, false);
      assert.equal(await thumbs.nextPublished(0), null);
      assert.equal((await fetch(`${base}/thumbnails`, { headers: { 'x-user': 'two' } })).status, 403);
    } finally { await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
  } finally { await pool.end(); await admin.query(`DROP SCHEMA ${schema} CASCADE`); await admin.end(); }
});
