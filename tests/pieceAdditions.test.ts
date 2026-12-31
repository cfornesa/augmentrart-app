import test from 'node:test';
import { threeSession, insert, transformThree, changeThree, historyThree, copyThree, pasteThree, deleteThree } from '../src/core/threeSession.js';
import assert from 'node:assert/strict';
import { validAdditions, type AdditionRecord } from '../src/core/pieceAdditions.js';
import { buildPieceDocument } from '../src/core/pieceDocument.js';
import { PostgresAdditionsStore } from '../src/server/db/additionsStore.js';
import { PostgresStore } from '../src/server/db/store.js';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { withDrawingSchema, seedDrawingFixture } from './photoDrawingFixture.js';

export const fixture: AdditionRecord = { version:1, folders:[], rootOrder:['one'], objects:[
  { id:'one', kind:'cube', name:'Cube', position:[0,0,0], rotation:[0,0,0], size:[1,1,1],
    colour:'#ff0000', opacity:100, hidden:false, folderId:null }
] };
test('additions validate shapes, references and limits', () => {
  assert.ok(validAdditions(fixture));
  for (const patch of [{size:[1,2,1]}, {position:[Infinity,0,0]}, {colour:'red'}, {opacity:101},
    {folderId:'missing'}, {name:'x'.repeat(81)}, {kind:'model'}, {hidden:0}])
    assert.equal(validAdditions({...fixture,objects:[{...fixture.objects[0],...patch}]}),false);
  assert.equal(validAdditions({...fixture,rootOrder:[]}),false);
  assert.equal(validAdditions({...fixture,objects:Array(201).fill(fixture.objects[0])}),false);
  assert.equal(validAdditions({...fixture,folders:Array(51).fill({})}),false);
  assert.equal(validAdditions({...fixture,extra:'x'.repeat(262144)}),false);
});
test('unmodified documents omit the host and record data cannot close its script', () => {
  const version = {htmlCode:'<p>piece</p>',cssCode:'',generatedCode:''};
  assert.ok(!buildPieceDocument({title:'test',version}).includes('additions-host'));
  const doc = buildPieceDocument({title:'test',version,additions:{...fixture,objects:[{...fixture.objects[0]!,name:'</script>'}]}});
  assert.ok(doc.includes('\\u003c/script>'));
});
test('record revisions, ownership, and previous public reader with additive schema', {skip:!process.env.DATABASE_URL}, async () => {
  await withDrawingSchema(process.env.DATABASE_URL!,async (url,pool) => {
    await migrateDatabase(url); await migrateDatabase(url);
    const {owner,slug} = await seedDrawingFixture(pool);
    const store = new PostgresAdditionsStore(pool);
    const oldReader = new PostgresStore(pool);
    const before = await oldReader.getPublicPieceBySlug(slug);
    assert.ok(before);
    assert.deepEqual(await store.read(slug),{record:null,revision:0,hasThumbnail:false});
    assert.deepEqual(await store.save(slug,owner,0,fixture),{revision:1,usedThumbnail:false});
    assert.equal(await store.save(slug,owner,0,fixture),'stale');
    assert.equal(await store.save(slug,owner+1000,1,fixture),'forbidden');
    assert.deepEqual(await store.read(slug),{record:fixture,revision:1,hasThumbnail:false});
    assert.deepEqual(await oldReader.getPublicPieceBySlug(slug),before);
  });
});

import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { createAdditionsRoutes } from '../src/server/features/additions/routes.js';

test('additions routes enforce ownership, validation and stale sentence', {skip:!process.env.DATABASE_URL}, async () => {
  await withDrawingSchema(process.env.DATABASE_URL!,async (url,pool) => {
    await migrateDatabase(url);
    const {owner,slug} = await seedDrawingFixture(pool);
    const code = async () => (await pool.query(`SELECT v.html_code, v.css_code, v.generated_code
      FROM pieces p JOIN piece_versions v ON v.id=p.current_version_id WHERE p.slug=$1`,[slug])).rows;
    const original = await code();
    const app=express(); app.use(express.json());
    app.use('/api',createAdditionsRoutes(new PostgresAdditionsStore(pool),{configured:true,
      readUserId:req=>(req as express.Request).get('Authorization') ?? null,
      lookup:{async findArtistByClerkUserId(id){return {id:id === 'owner' ? owner : owner+1,deleted:false};}}
    }));
    const server=app.listen(0,'127.0.0.1'); await once(server,'listening');
    const endpoint='http://127.0.0.1:'+ (server.address() as AddressInfo).port +'/api/pieces/'+slug+'/additions';
    const save=(who:string,revision:number,record:unknown)=>fetch(endpoint,{method:'POST',
      headers:{'Content-Type':'application/json',...(who ? {Authorization:who} : {})},body:JSON.stringify({revision,record})});
    try {
      assert.equal((await fetch(endpoint)).status,200);
      assert.equal((await save('',0,fixture)).status,401);
      assert.equal((await save('other',0,fixture)).status,403);
      assert.equal((await save('owner',0,{})).status,400);
      assert.equal((await save('owner',0,fixture)).status,200);
      const stale=await save('owner',0,fixture);
      assert.equal(stale.status,409);
      assert.deepEqual(await stale.json(),{error:'stale',message:'Someone saved a newer drawing. Reload to see it.'});
      assert.deepEqual(await (await fetch(endpoint)).json(),{record:fixture,revision:1,hasThumbnail:false});
      let session=threeSession();
      for (const kind of ['sphere','cube','box'] as const) session=insert(session,kind,[0,0,2]);
      session=transformThree(session,'position',0,2,true);
      session=transformThree(session,'size',1,2);
      session=transformThree(session,'rotation',2,45);
      session=changeThree(session,o=>({...o,colour:'#ff0000',opacity:40,name:'Renamed'}));
      session=historyThree(historyThree(session),true);
      session=deleteThree(pasteThree(copyThree(session)));
      assert.equal((await save('owner',1,session.record)).status,200);
      assert.deepEqual((await (await fetch(endpoint)).json()).record,session.record);
      assert.deepEqual(await code(),original);
    } finally { await new Promise<void>(resolve=>server.close(()=>resolve())); }
  });
});
