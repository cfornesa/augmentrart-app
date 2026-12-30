import test from 'node:test';
import assert from 'node:assert/strict';
import { canSaveDrawing, validDrawingPng } from '../src/server/db/photoDrawingRules.js';

test('save access requires sign-in and respects ownership and visibility', () => {
  for (const setting of ['off', 'owner', 'signed-in', 'anyone']) {
    assert.equal(canSaveDrawing(setting, false, false, true), false);
    assert.equal(canSaveDrawing(setting, true, true, false), setting !== 'off');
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
    app.post('/api/photo/pieces/:slug/drawing', express.json({limit:'7mb'}));
    app.use('/api',createDrawingRoutes(new PostgresPhotoDrawingStore(pool), {
      configured:true, readUserId: req => (req as express.Request).get('Authorization') ?? null,
      lookup: { async findArtistByClerkUserId(id) { return {id:id === 'owner' ? owner : other,deleted:false}; } },
    }));
    server = app.listen(0, '127.0.0.1'); await once(server,'listening');
    const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/photo/pieces/' + slug + '/drawing';
    const save = (who: string, revision = 0, body: Buffer = png()) => fetch(base, { method:'POST',
      headers: { ...(who ? {Authorization:who} : {}), 'Content-Type':'application/json', 'X-Drawing-Revision':String(revision), 'X-Photo-File-Id':file }, body: JSON.stringify({ png: body.toString('base64'), base: 'none', marks: [], baseErase: [], baseHidden: false, background: { colour: '#ffffff', opacity: 100 } }) });
    const read = async (who = '') => (await fetch(base, {headers: who ? {Authorization:who} : {}})).json() as Promise<{png:string|null;revision:number}>;
    for (const setting of ['off','owner','signed-in','anyone']) {
      await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[writeSetting(code,setting,'drawing'),version]);
      for (const who of ['', 'other', 'owner']) {
        const expected = (who === 'owner' && setting !== 'off') || (who === 'other' && ['signed-in','anyone'].includes(setting));
        const response = await save(who, (await read()).revision);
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
    assert.equal((await save('owner',0,Buffer.alloc(2097153))).status,400);
    const initial = (await read()).revision;
    assert.equal((await save('owner',initial)).status,200);
    assert.equal((await save('owner',initial)).status,409);
    assert.equal((await read()).revision,initial + 1);
    assert.ok((await read()).png);
    const folderDrawing = { png: png().toString('base64'), base: 'none',
      marks: [{ id: 1, kind: 'line', points: [{ x: 1, y: 2 }, { x: 4, y: 5 }], colour: '#123456',
        width: 2, hidden: false, erase: [], folderId: 'folder-1' }],
      folders: [{ id: 'folder-1', name: 'Folder' }], layerOrder: [1],
      baseErase: [], baseHidden: false, background: { colour: '#ffffff', opacity: 100 } };
    const postFolder = (body: unknown) => fetch(base, { method: 'POST',
      headers: { Authorization: 'owner', 'Content-Type': 'application/json', 'X-Drawing-Revision': String(initial + 1), 'X-Photo-File-Id': file },
      body: JSON.stringify(body) });
    assert.equal((await postFolder({ ...folderDrawing, folders: [] })).status, 400);
    assert.equal((await postFolder(folderDrawing)).status, 200);
    const restored = await (await fetch(base, { headers: { Authorization: 'owner' } })).json();
    assert.deepEqual(restored.folders, folderDrawing.folders);
    assert.deepEqual(restored.layerOrder, [1]);
    assert.equal(restored.marks[0].folderId, 'folder-1');
    const transform = { x: 12, y: -3, width: 800, height: 625 };
    const transformed = await fetch(base, { method: 'POST', headers: { Authorization: 'owner', 'Content-Type': 'application/json',
      'X-Drawing-Revision': String(initial + 2), 'X-Photo-File-Id': file }, body: JSON.stringify({
      png: png().toString('base64'), base: png().toString('base64'), baseTransform: transform,
      marks: [], baseErase: [], baseHidden: false, background: { colour: '#ffffff', opacity: 100 }
    }) });
    assert.equal(transformed.status, 200);
    assert.deepEqual((await read() as { baseTransform?: unknown }).baseTransform, transform);

    const oversized = { png: png().toString('base64'), base: 'none', marks: Array(501).fill({}),
      baseErase: [], baseHidden: false, background: { colour: '#ffffff', opacity: 100 } };
    const invalid = await fetch(base, { method: 'POST', headers: { Authorization: 'owner', 'Content-Type': 'application/json',
      'X-Drawing-Revision': String(initial + 3), 'X-Photo-File-Id': file }, body: JSON.stringify(oversized) });
    assert.equal(invalid.status, 400);
    await pool.query('UPDATE photo_drawings SET marks=$1 WHERE piece_id=$2 AND photo_file_id=$3',
      [JSON.stringify(oversized.marks), piece, file]);
    assert.equal((await fetch(base)).status, 500);
    await pool.query("UPDATE photo_drawings SET marks='[]'::jsonb WHERE piece_id=$1 AND photo_file_id=$2", [piece, file]);
    assert.equal((await fetch(base,{method:'DELETE',headers:{Authorization:'other'}})).status,403);
    await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[writeSetting(photoPiece(second,'Photo').code.htmlCode,'anyone','drawing'),version]);
    assert.equal((await read()).png,null);
    const stalePhoto = await save('owner',initial + 1);
    assert.equal(stalePhoto.status,409);
    assert.deepEqual(await stalePhoto.json(), {error:'stale'});
    assert.equal((await pool.query('SELECT 1 FROM photo_drawings WHERE piece_id=$1 AND photo_file_id=$2',[piece,second])).rowCount,0);
    const saveB = await fetch(base,{method:'POST',headers:{Authorization:'owner','Content-Type':'application/json',
      'X-Drawing-Revision':'0','X-Photo-File-Id':second},body:JSON.stringify({ png: png().toString('base64'), base: 'none', marks: [], baseErase: [], baseHidden: false, background: { colour: '#ffffff', opacity: 100 } })});
    assert.equal(saveB.status,200);
    await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[writeSetting(code,'anyone','drawing'),version]);
    assert.ok((await read()).png);

    const held = (await read()).revision;
    assert.equal((await fetch(base,{method:'DELETE',headers:{Authorization:'owner'}})).status,204);
    const cleared = await read();
    assert.equal(cleared.png,null);
    assert.ok(cleared.revision > held);
    assert.equal((await save('owner',cleared.revision)).status,200);
    assert.equal((await save('owner',held)).status,409);
    assert.ok((await read()).png);

    await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[writeSetting(photoPiece(second,'Photo').code.htmlCode,'anyone','drawing'),version]);
    assert.ok((await read()).png);

    await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[writeSetting(code,'off','drawing'),version]);
    assert.equal((await save('owner')).status,403);
    assert.equal((await fetch(base,{method:'DELETE',headers:{Authorization:'owner'}})).status,204);
  } finally {
    if (server) { server.close(); await once(server,'close'); }
  }
  });
});

for (const finding of ['F2', 'F3', 'pair', 'F5'] as const) {
  test('drawing regression ' + finding, { skip: !process.env.DATABASE_URL }, async () => {
    await withDrawingSchema(process.env.DATABASE_URL!, async (url, pool) => {
      await migrateDatabase(url);
      const f = await seedDrawingFixture(pool);
      const store = new PostgresPhotoDrawingStore(pool);
      const save = (slug: string, artist: number, revision: number, png: Buffer, file: string) =>
        store.save(slug, artist, revision, { png, base: 'none', marks: [], baseErase: [], baseHidden: false,
          background: { colour: '#ffffff', opacity: 100 } }, file);
      await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[writeSetting(f.code,'anyone','drawing'),f.version]);
      const a = Buffer.from('A'), b = Buffer.from('B');
      if (finding === 'F5') {
        await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[writeSetting(f.code,'off','drawing'),f.version]);
        assert.equal(await save(f.slug,f.owner,0,a,f.file),'forbidden');
        assert.equal(await store.clear(f.slug,f.owner),'cleared');
        return;
      }
      assert.equal(await save(f.slug,f.owner,0,a,f.file),'saved');
      if (finding === 'F3') {
        const held = (await store.read(f.slug,f.owner))!.revision;
        await store.clear(f.slug,f.owner);
        const cleared = (await store.read(f.slug,f.owner))!.revision;
        assert.ok(cleared > held);
        assert.equal(await save(f.slug,f.owner,cleared,b,f.file),'saved');
        assert.equal(await save(f.slug,f.owner,held,a,f.file),'stale');
        assert.deepEqual((await store.read(f.slug,f.owner))!.png,b);
        return;
      }
      await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[writeSetting(photoPiece(f.second,'Photo').code.htmlCode,'anyone','drawing'),f.version]);
      assert.equal((await store.read(f.slug,f.owner))!.png,null);
      if (finding === 'F2') {
        assert.equal(await save(f.slug,f.owner,1,a,f.file),'stale');
        assert.equal((await pool.query('SELECT 1 FROM photo_drawings WHERE photo_file_id=$1',[f.second])).rowCount,0);
        return;
      }
      assert.equal(await save(f.slug,f.owner,0,b,f.second),'saved');
      await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[f.code,f.version]);
      assert.deepEqual((await store.read(f.slug,f.owner))!.png,a);
      assert.equal((await pool.query('SELECT 1 FROM photo_drawings WHERE piece_id=$1 AND photo_file_id=$2',[f.piece,f.second])).rowCount,1);
    });
  });
}

test('0022 preserves existing drawing pairs and can run twice', { skip: !process.env.DATABASE_URL }, async () => {
  const { readFile } = await import('node:fs/promises');
  const migration = await readFile(new URL('../src/server/db/migrations/0022_photo_drawing_pair.sql', import.meta.url),'utf8');
  await withDrawingSchema(process.env.DATABASE_URL!, async (url,pool) => {
    await migrateDatabase(url);
    const f = await seedDrawingFixture(pool);
    await pool.query('ALTER TABLE photo_drawings DROP CONSTRAINT photo_drawings_pkey, ADD PRIMARY KEY (piece_id)');
    await pool.query('INSERT INTO photo_drawings (piece_id,photo_file_id,png,revision,artist_id) VALUES ($1,$2,$3,1,$4)',[f.piece,f.file,Buffer.from('A'),f.owner]);
    await pool.query(migration);
    await pool.query(migration);
    const rows = await pool.query('SELECT piece_id,photo_file_id,png FROM photo_drawings');
    assert.deepEqual(rows.rows,[{piece_id:f.piece,photo_file_id:f.file,png:Buffer.from('A')}]);
    await pool.query('INSERT INTO photo_drawings (piece_id,photo_file_id,png,revision,artist_id) VALUES ($1,$2,$3,1,$4)',[f.piece,f.second,Buffer.from('B'),f.owner]);
  });
});

test('0023 is repeatable and preserves an earlier drawing as a fixed base on save', { skip: !process.env.DATABASE_URL }, async () => {
  const { readFile } = await import('node:fs/promises');
  const migration = await readFile(new URL('../src/server/db/migrations/0023_photo_drawing_marks.sql', import.meta.url), 'utf8');
  await withDrawingSchema(process.env.DATABASE_URL!, async (url, pool) => {
    await migrateDatabase(url);
    const f = await seedDrawingFixture(pool);
    const image = png();
    await pool.query('INSERT INTO photo_drawings (piece_id,photo_file_id,png,revision,artist_id) VALUES ($1,$2,$3,1,$4)',
      [f.piece, f.file, image, f.owner]);
    await pool.query(migration); await pool.query(migration);
    const store = new PostgresPhotoDrawingStore(pool);
    const old = (await store.read(f.slug, f.owner))!;
    assert.deepEqual(old.base, image); assert.deepEqual(old.marks, []);
    const marks = [{ id: 1, kind: 'line' as const, points: [{ x: 2, y: 3 }, { x: 4, y: 5 }],
      colour: '#ff0000', width: 2, hidden: false, erase: [] }];
    const background = { colour: '#123abc', opacity: 37 };
    assert.equal(await store.save(f.slug, f.owner, 1, { png: image, base: 'keep', marks, baseErase: [], baseHidden: false, background }, f.file), 'saved');
    const loaded = (await store.read(f.slug, f.owner))!;
    assert.deepEqual(loaded.base, image); assert.deepEqual(loaded.marks, marks); assert.deepEqual(loaded.background, background);
  });
});
