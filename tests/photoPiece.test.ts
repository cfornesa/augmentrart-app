import assert from 'node:assert/strict';
import test from 'node:test';
import { readSetting, writeSetting } from '../src/core/pieceRegistry.js';
import * as registry from '../src/core/pieceRegistry.js';

test('existing pieces default to code and drawing off', () => {
  assert.equal(readSetting('<main>old</main>', 'piece-type'), 'code');
  assert.equal(readSetting('<main>old</main>', 'drawing'), 'off');
});
test('AI settings cannot change photo type or drawing permission', () => {
  const allowed = (registry as unknown as { isAiSettingChangeAllowed: (a: string, b: string) => boolean }).isAiSettingChangeAllowed;
  const original = '<div id="augmentrart-settings"></div>';
  for (const [key, value] of [['piece-type', 'photo'], ['drawing', 'anyone']]) {
    const changed = original.replace('>', ` data-${key}="${value}">`);
    assert.equal(allowed(original, changed), false);
  }
});

import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
const photoModule = '../src/server/features/photo/routes.js';
async function withPhotoServer(run: (url: string, created: unknown[]) => Promise<void>) {
  const created: unknown[] = [];
  const image = 'a'.repeat(32), audio = 'b'.repeat(32), foreign = 'c'.repeat(32);
  const files = { async findLiveForLiveArtist(id: string) {
    if (![image, audio, foreign].includes(id)) return null;
    return { id, artistId: id === foreign ? 2 : 1, role: id === audio ? 'audio' : 'image',
      confirmedAt: '2026-01-01', altText: 'A mountain', title: 'Mountain' };
  }};
  const workspace = { async createDraft(...args: unknown[]) { created.push(args); return { slug: 'photo' }; } };
  const app = express(); app.use(express.json());
  const { createPhotoRoutes } = await import(photoModule);
  app.use('/api', createPhotoRoutes({ files, workspace }, {
    configured: true, lookup: { async findArtistByClerkUserId() { return { id: 1, deleted: false }; } },
    readUserId: () => 'owner',
  }));
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  try { await run('http://127.0.0.1:' + (server.address() as AddressInfo).port, created); }
  finally { server.close(); await once(server, 'close'); }
}
for (const [label, id] of [['another artist file', 'c'.repeat(32)], ['non-image file', 'b'.repeat(32)]] as const) {
  test('creation rejects ' + label, async () => {
    await withPhotoServer(async (url, created) => {
      const response = await fetch(url + '/api/photo/pieces', { method: 'POST',
        headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fileId: id }) });
      assert.equal(response.status, 400); assert.equal(created.length, 0);
    });
  });
}

import { photoPiece, changePiecePhoto } from '../src/core/photoPiece.js';
import { Pool } from 'pg';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresFileStore } from '../src/server/db/fileStore.js';
import { PostgresWorkspaceStore } from '../src/server/db/workspaceStore.js';
import { PostgresPublishingStore } from '../src/server/db/publishingStore.js';
import { PostgresEditorStore } from '../src/server/db/editorStore.js';
import { PostgresThumbnailStore } from '../src/server/db/thumbnailStore.js';
import { PostgresStore } from '../src/server/db/store.js';

test('photo references are public only for the published current version', { skip: !process.env.DATABASE_URL }, async () => {
  const url = process.env.DATABASE_URL!;
  await migrateDatabase(url);
  const pool = new Pool({ connectionString: url });
  try {
    const artist = (await pool.query<{ id: number }>("INSERT INTO artists (slug,name) VALUES ('photo-test-owner','Photo owner') RETURNING id")).rows[0]!.id;
    const id = 'd'.repeat(32), nextId = 'e'.repeat(32);
    for (const fileId of [id, nextId]) await pool.query(
      "INSERT INTO files (id,artist_id,object_name,role,content_type,size_bytes,original_name,title,alt_text,confirmed_at) VALUES ($1,$2,$3,'image','image/png',10,'photo.png','Photo','Mountain',NOW())",
      [fileId, artist, 'uploads/' + fileId + '.png']);
    const files = new PostgresFileStore(pool);
    const content = photoPiece(id, 'Mountain');
    const { slug } = await new PostgresWorkspaceStore(pool).createDraft(artist, 'Photo test', 'blank', content);
    const editor = new PostgresEditorStore(pool);
    const publishing = new PostgresPublishingStore(pool);
    assert.equal((await files.findForServing(id))?.isPublic, false);
    const version = (await editor.read(artist, slug))!.version;
    const thumbnailId = 'f'.repeat(32);
    assert.equal(await new PostgresThumbnailStore(pool).save(version.id, {
      id: thumbnailId, artistId: artist, objectName: 'uploads/thumbnail.png', role: 'image',
      contentType: 'image/png', sizeBytes: 10, originalName: 'thumbnail.png',
    }, false), true);
    await publishing.changeStatus(artist, slug, 'active');
    assert.equal((await files.findForServing(id))?.isPublic, true);
    const gallery = await new PostgresStore(pool).listPublicPieces(24, 0);
    assert.equal(gallery.pieces.find(piece => piece.slug === slug)?.thumbnailUrl, '/files/' + thumbnailId);
    const current = (await editor.read(artist, slug))!;
    const changed = changePiecePhoto(current.version, id, nextId, 'Next mountain');
    const saved = await editor.save(artist, slug, current.version.id, changed, undefined, photoPiece(nextId, 'Next mountain').mediaRefs);
    assert.notEqual(typeof saved, 'string');
    assert.equal((await files.findForServing(id))?.isPublic, false);
    assert.equal((await files.findForServing(nextId))?.isPublic, true);
    await publishing.changeStatus(artist, slug, 'draft');
    assert.equal((await files.findForServing(nextId))?.isPublic, false);
  } finally { await pool.end(); }
});
