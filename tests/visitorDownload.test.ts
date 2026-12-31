import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { Readable } from 'node:stream';
import test from 'node:test';
import express from 'express';
import { unzipSync, strFromU8 } from 'fflate';
import { readSetting, writeSetting, isAiSettingChangeAllowed } from '../src/core/pieceRegistry.js';
import { insert, threeSession } from '../src/core/threeSession.js';
import { PostgresEditorStore } from '../src/server/db/editorStore.js';
import { PostgresAdditionsStore } from '../src/server/db/additionsStore.js';
import { PostgresFileStore } from '../src/server/db/fileStore.js';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { createDownloadRoutes, visitorDownloadLimit } from '../src/server/features/download/routes.js';
import { withDrawingSchema, seedDrawingFixture } from './photoDrawingFixture.js';
import { pngBytes } from './fixtures/uploadBytes.js';

test('visitor downloads default off and AI cannot change the artist setting', () => {
  const original = '<div id="augmentrart-settings" data-download="on"></div>';
  const enabled = writeSetting(original, 'on', 'visitor-download');
  assert.equal(readSetting(original, 'visitor-download'), 'off');
  assert.equal(readSetting(enabled, 'visitor-download'), 'on');
  assert.equal(readSetting(enabled, 'download'), 'on');
  assert.equal(isAiSettingChangeAllowed(original, enabled), false);
  assert.equal(isAiSettingChangeAllowed(enabled, writeSetting(enabled, 'off', 'visitor-download')), false);
});

test('visitor download window resets and bounds clients and total work', () => {
  let time = 0;
  const allow = visitorDownloadLimit(() => time);
  for (let i = 0; i < 12; i++) assert.equal(allow('one'), true);
  assert.equal(allow('one'), false);
  for (let i = 0; i < 108; i++) assert.equal(allow('client' + i), true);
  assert.equal(allow('new'), false);
  time = 60_000;
  assert.equal(allow('one'), true);
});

test('visitor ZIP respects visibility, local records, drawing and owner permissions', {
  skip: !process.env.DATABASE_URL,
}, async () => {
  await withDrawingSchema(process.env.DATABASE_URL!, async (url, pool) => {
    await migrateDatabase(url);
    const f = await seedDrawingFixture(pool);
    const original = insert(threeSession(), 'cube', [0, 0, 0]).record;
    const local = insert(threeSession(original), 'sphere', [1, 0, 0]).record;
    const additions = new PostgresAdditionsStore(pool);
    assert.deepEqual(await additions.save(f.slug, f.owner, 0, original), { revision: 1, usedThumbnail: false });
    const bytes = pngBytes();
    const storage = { async read() { return Readable.from([bytes]); } } as unknown as import('../src/server/storage/fileStorage.js').FileStorage;
    const lookup = { async findArtistByClerkUserId(id: string) { return id === 'owner' ? { id: f.owner, deleted: false } : null; } };
    const app = express();
    app.use(createDownloadRoutes({ pieces: new PostgresEditorStore(pool), additions, files: new PostgresFileStore(pool),
      storage, modelScriptPath: '/unused' }, { configured: true, lookup,
      readUserId: req => (req as express.Request).get('authorization') ?? null }));
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
    const post = (body: unknown = {}) => fetch(base + '/download/visitor/' + f.slug, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    try {
      assert.equal((await post()).status, 403);
      const enabled = writeSetting(f.code, 'on', 'visitor-download');
      await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2', [enabled, f.version]);
      const before = JSON.stringify((await additions.read(f.slug))?.record);
      assert.equal((await post({ record: { version: 1 } })).status, 400);
      const response = await post({ record: local, drawing: bytes.toString('base64'), options: { selection: '0000' } });
      assert.equal(response.status, 200);
      const zip = unzipSync(new Uint8Array(await response.arrayBuffer()));
      assert.deepEqual(JSON.parse(strFromU8(zip['additions.json']!)), local);
      assert.deepEqual(Buffer.from(zip['assets/drawing.png']!), bytes);
      assert.ok(zip['assets/media/' + f.file + '.png']);
      assert.ok(strFromU8(zip[f.slug + '.html']!).includes('augmentrartAdditions'));
      assert.equal(JSON.stringify((await additions.read(f.slug))?.record), before);
      const owner = await fetch(base + '/download/pieces/' + f.slug + '?selection=0000', { headers: { authorization: 'owner' } });
      assert.equal(owner.status, 200);
      const ownerZip = unzipSync(new Uint8Array(await owner.arrayBuffer()));
      assert.deepEqual(JSON.parse(strFromU8(ownerZip['additions.json']!)), original);
      await pool.query("UPDATE pieces SET status='draft' WHERE id=$1", [f.piece]);
      assert.equal((await post({ record: local })).status, 404);
      await pool.query("UPDATE pieces SET status='active' WHERE id=$1", [f.piece]);
      await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2', [writeSetting(enabled, 'off', 'download'), f.version]);
      assert.equal((await fetch(base + '/download/pieces/' + f.slug, { headers: { authorization: 'owner' } })).status, 403);
      assert.equal((await post()).status, 200);
      for (let i = 0; i < 7; i++) assert.equal((await post({ options: { selection: '0000' } })).status, 200);
      const limited = await post();
      assert.equal(limited.status, 429);
      assert.deepEqual(await limited.json(), { error: 'rate_limited' });
    } finally { server.close(); }
  });
});
