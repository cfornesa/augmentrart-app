import test from 'node:test';
import assert from 'node:assert/strict';
import { canSaveDrawing, validDrawingPng } from '../src/server/db/photoDrawingRules.js';

test('save access requires sign-in and respects ownership and visibility', () => {
  for (const setting of ['off', 'owner', 'signed-in', 'anyone']) {
    assert.equal(canSaveDrawing(setting, false, false, true), false);
    assert.equal(canSaveDrawing(setting, true, true, false), true);
    assert.equal(canSaveDrawing(setting, true, false, false), false);
    assert.equal(canSaveDrawing(setting, true, false, true), ['signed-in', 'anyone'].includes(setting));
  }
});
test('drawing rejects non-PNG and oversized data', () => {
  assert.equal(validDrawingPng(Buffer.from('not a png')), false);
  assert.equal(validDrawingPng(Buffer.alloc(2 * 1024 * 1024 + 1)), false);
});

import { crc32, deflateSync } from 'node:zlib';
import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresPhotoDrawingStore } from '../src/server/db/photoDrawingStore.js';
import { createDrawingRoutes } from '../src/server/features/photo/drawingRoutes.js';
import { photoPiece } from '../src/core/photoPiece.js';
import { withDrawingSchema, seedDrawingFixture } from './photoDrawingFixture.js';
import { writeSetting } from '../src/core/pieceRegistry.js';

function png() {
  function chunk(type: string, data: Buffer) {
    const tag = Buffer.from(type);
    const length = Buffer.alloc(4); length.writeUInt32BE(data.length);
    const checksum = Buffer.alloc(4); checksum.writeUInt32BE(crc32(Buffer.concat([tag, data])));
    return Buffer.concat([length, tag, data, checksum]);
  }
  const header = Buffer.alloc(13); header.writeUInt32BE(1, 0); header.writeUInt32BE(1, 4); header[8] = 8; header[9] = 6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.from([0,255,0,0,255]))), chunk('IEND', Buffer.alloc(0))]);
}

test('photo drawing routes enforce every access setting, visibility, revision and photo match', { skip: !process.env.DATABASE_URL }, async () => {
  await withDrawingSchema(process.env.DATABASE_URL!, async (url, pool) => {
    await migrateDatabase(url); await migrateDatabase(url);
    const { owner, file, second, piece, code, version, slug } = await seedDrawingFixture(pool);
    const other = (await pool.query<{id:number}>("INSERT INTO artists (slug,name) VALUES ('drawing-other','Other') RETURNING id")).rows[0]!.id;
    let server: ReturnType<express.Express['listen']> | undefined;
    try {
    const app = express();
    app.post('/api/photo/pieces/:slug/drawing', express.raw({type:'*/*',limit:2097152}));
    app.use('/api',createDrawingRoutes(new PostgresPhotoDrawingStore(pool), {
      configured:true, readUserId: req => (req as express.Request).get('Authorization') ?? null,
      lookup: { async findArtistByClerkUserId(id) { return {id:id === 'owner' ? owner : other,deleted:false}; } },
    }));
    server = app.listen(0, '127.0.0.1'); await once(server,'listening');
    const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/photo/pieces/' + slug + '/drawing';
    const save = (who: string, revision = 0, body: Buffer = png()) => fetch(base, { method:'POST',
      headers: { ...(who ? {Authorization:who} : {}), 'Content-Type':'image/png', 'X-Drawing-Revision':String(revision) }, body: new Uint8Array(body) });
    const read = async (who = '') => (await fetch(base, {headers: who ? {Authorization:who} : {}})).json() as Promise<{png:string|null;revision:number}>;
    for (const setting of ['off','owner','signed-in','anyone']) {
      await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[writeSetting(code,setting,'drawing'),version]);
      for (const who of ['', 'other', 'owner']) {
        const expected = who === 'owner' || (who === 'other' && ['signed-in','anyone'].includes(setting));
        const response = await save(who);
        assert.equal(response.status, expected ? 200 : who ? 403 : 401, setting + ' ' + who);
        await fetch(base,{method:'DELETE',headers:{Authorization:'owner'}});
      }
    }
    await pool.query("UPDATE pieces SET status='draft' WHERE id=$1",[piece]);
    assert.equal((await fetch(base)).status,404);
    assert.equal((await save('other')).status,404);
    assert.equal((await fetch(base,{headers:{Authorization:'owner'}})).status,200);
    await pool.query("UPDATE pieces SET status='active' WHERE id=$1",[piece]);
    assert.equal((await save('owner',0,Buffer.from('bad'))).status,400);
    assert.equal((await save('owner',0,Buffer.alloc(2097153))).status,413);
    assert.equal((await save('owner')).status,200);
    assert.equal((await save('owner',0)).status,409);
    assert.equal((await read()).revision,1);
    assert.ok((await read()).png);
    assert.equal((await fetch(base,{method:'DELETE',headers:{Authorization:'other'}})).status,403);
    await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[photoPiece(second,'Photo').code.htmlCode,version]);
    assert.equal((await read()).png,null);
    await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[code,version]);
    assert.ok((await read()).png);
    assert.equal((await fetch(base,{method:'DELETE',headers:{Authorization:'owner'}})).status,204);
    assert.equal((await read()).png,null);
  } finally {
    if (server) { server.close(); await once(server,'close'); }
  }
  });
});
