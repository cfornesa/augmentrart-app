import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { unzipSync, strFromU8 } from 'fflate';
import { writeSetting } from '../src/core/pieceRegistry.js';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresEditorStore } from '../src/server/db/editorStore.js';
import { createDownloadRoutes } from '../src/server/features/download/routes.js';
import { withDrawingSchema, seedDrawingFixture } from './photoDrawingFixture.js';
import { pngBytes } from './fixtures/uploadBytes.js';

test('visitor code downloads include the local picture and reject 3D drawing payloads', {
  skip: !process.env.DATABASE_URL
}, async () => {
  await withDrawingSchema(process.env.DATABASE_URL!, async (url, pool) => {
    await migrateDatabase(url);
    const f = await seedDrawingFixture(pool);
    const code = writeSetting(writeSetting('<main>Code piece</main>', 'on', 'visitor-download'), 'anyone', 'drawing');
    await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2', [code, f.version]);
    const app = express();
    app.use(createDownloadRoutes({ pieces: new PostgresEditorStore(pool), modelScriptPath: '/unused', mediaScriptPath: '/unused' },
      { configured: false, lookup: { async findArtistByClerkUserId() { return null; } }, readUserId: () => null }));
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const endpoint = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/download/visitor/' + f.slug;
    const png = pngBytes();
    const post = () => fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ drawing: png.toString('base64'), background: { colour: '#123456', opacity: 40 } }) });
    try {
      const response = await post();
      assert.equal(response.status, 200);
      const zip = unzipSync(new Uint8Array(await response.arrayBuffer()));
      assert.deepEqual(Buffer.from(zip['assets/drawing.png']!), png);
      const html = strFromU8(zip[f.slug + '.html']!);
      assert.ok(html.includes('assets/drawing.png'));
      assert.ok(html.includes('#123456'));
      await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2', [writeSetting(code + '<a-scene></a-scene>', '3d', 'piece-kind'), f.version]);
      assert.equal((await post()).status, 400);
    } finally { server.close(); }
  });
});
