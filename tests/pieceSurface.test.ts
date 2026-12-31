import test from 'node:test';
import assert from 'node:assert/strict';
import { crc32, deflateSync } from 'node:zlib';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { validSurface, emptySurface, SURFACE_CANVAS, type SurfaceRecord } from '../src/core/pieceSurface.js';
import { buildPieceDownload } from '../src/core/pieceDownload.js';
import { buildPieceDocument } from '../src/core/pieceDocument.js';
import { PostgresSurfaceStore } from '../src/server/db/surfaceStore.js';
import { createSurfaceRoutes } from '../src/server/features/surface/routes.js';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { withDrawingSchema, seedDrawingFixture } from './photoDrawingFixture.js';

const record: SurfaceRecord = {version:1,canvas:SURFACE_CANVAS,marks:[],folders:[],layerOrder:[],rootOrder:[],
  background:{colour:'#ffffff',opacity:0},baseErase:[],baseHidden:false};
function png() {
  function chunk(type:string,data:Buffer) {
    const tag=Buffer.from(type), len=Buffer.alloc(4), sum=Buffer.alloc(4);
    len.writeUInt32BE(data.length); sum.writeUInt32BE(crc32(Buffer.concat([tag,data])));
    return Buffer.concat([len,tag,data,sum]);
  }
  const header=Buffer.alloc(13); header.writeUInt32BE(800); header.writeUInt32BE(600,4); header[8]=8; header[9]=6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),
    chunk('IDAT',deflateSync(Buffer.alloc((800*4+1)*600))),chunk('IEND',Buffer.alloc(0))]);
}
test('surface validation and unchanged documents without a surface', () => {
  assert.deepEqual(emptySurface(),record);
  assert.ok(validSurface(record));
  for (const patch of [{version:2},{canvas:{width:1200,height:1600}},{baseHidden:true},{baseErase:[{}]},
    {background:{colour:'red',opacity:0}},{marks:[{}]},{extra:'x'.repeat(1048576)}])
    assert.equal(validSurface({...record,...patch}),false);
  const version={htmlCode:'<main>hello</main>',cssCode:'',generatedCode:''};
  assert.equal(buildPieceDocument({title:'x',version}),buildPieceDocument({title:'x',version,surface:null}));
  const doc=buildPieceDocument({title:'x',version,surface:{record,png:'AAAA'}});
  assert.ok(doc.includes('pointerEvents'));
  assert.ok(buildPieceDownload({title:'x',version,view:'regular',pieceUrl:'/',surface:{record,png:'AAAA'}})
    .includes('augmentrartSurfaceImage'));
  assert.ok(!buildPieceDocument({title:'x',version,surface:{record,png:'AAAA'},pageSurface:true}).includes("canvas.dataset.augmentrartSurface"));
});
test('0028 repeatability and surface routes enforce visibility, ownership, limits and revisions', {skip:!process.env.DATABASE_URL}, async () => {
  await withDrawingSchema(process.env.DATABASE_URL!,async (url,pool) => {
    await migrateDatabase(url); await migrateDatabase(url);
    const {owner,slug,piece,version}=await seedDrawingFixture(pool);
    assert.equal(await new PostgresSurfaceStore(pool).save(slug,owner,0,record,png()),'forbidden');
    await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',['<main>fixture</main>',version]);
    const original=(await pool.query('SELECT html_code,css_code,generated_code FROM piece_versions WHERE id=$1',[version])).rows;
    const app=express(); app.use(express.json({limit:'7mb'}));
    app.use('/api',createSurfaceRoutes(new PostgresSurfaceStore(pool),{configured:true,
      readUserId:req=>(req as express.Request).get('Authorization') ?? null,
      lookup:{async findArtistByClerkUserId(id){return {id:id==='owner'?owner:owner+1000,deleted:false};}}}));
    const server=app.listen(0,'127.0.0.1'); await once(server,'listening');
    const endpoint='http://127.0.0.1:'+(server.address() as AddressInfo).port+'/api/pieces/'+slug+'/surface';
    const data={revision:0,record,png:png().toString('base64')};
    const post=(who:string,body:unknown)=>fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:who},body:JSON.stringify(body)});
    try {
      assert.equal((await fetch(endpoint)).status,200);
      assert.equal((await post('',data)).status,401);
      assert.equal((await post('other',data)).status,403);
      assert.equal((await post('owner',{...data,record:{}})).status,400);
      assert.equal((await post('owner',{...data,png:'AAAA'})).status,400);
      assert.equal((await post('owner',{...data,png:'A'.repeat(2800004)})).status,400);
      const saved=await post('owner',data); assert.equal(saved.status,200,await saved.text());
      assert.equal((await post('owner',data)).status,409);
      assert.equal((await pool.query('SELECT count(*)::int AS n FROM piece_surfaces WHERE piece_id=$1',[piece])).rows[0].n,1);
      assert.deepEqual((await pool.query('SELECT html_code,css_code,generated_code FROM piece_versions WHERE id=$1',[version])).rows,original);
      await pool.query("UPDATE pieces SET status='draft' WHERE id=$1",[piece]);
      assert.equal((await fetch(endpoint)).status,404);
      assert.equal((await fetch(endpoint,{headers:{Authorization:'owner'}})).status,200);
      assert.equal((await post('other',{...data,revision:1})).status,404);
      assert.equal((await fetch(endpoint,{method:'DELETE',headers:{Authorization:'owner'}})).status,204);
    } finally {await new Promise<void>(resolve=>server.close(()=>resolve()));}
  });
});
