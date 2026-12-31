import test from 'node:test';
import assert from 'node:assert/strict';
import { readSetting, writeSetting, isAiSettingChangeAllowed } from '../src/core/pieceRegistry.js';
import { validAdditions } from '../src/core/pieceAdditions.js';
import { insert, threeSession } from '../src/core/threeSession.js';
import { readLocalThree, saveLocalThree } from '../src/web/features/additions/local.js';

test('visitor editing defaults off and only the artist settings path can change it',()=>{
  for (const html of ['', '<main>Existing</main>', '<div id="augmentrart-settings"></div>']) {
    assert.equal(readSetting(html,'visitor-editing'),'off');
    const on=writeSetting(html,'on','visitor-editing');
    assert.equal(readSetting(on,'visitor-editing'),'on');
    assert.equal(isAiSettingChangeAllowed(html,on),false);
    assert.equal(isAiSettingChangeAllowed(on,writeSetting(on,'off','visitor-editing')),false);
  }
});
test('local visitor records are validated and storage failures preserve the saved record',()=>{
  const data=new Map<string,string>();
  let fail=false;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:(key:string)=>data.get(key)??null,
    setItem:(key:string,value:string)=>{if(fail) throw new Error('full');data.set(key,value);}
  }});
  const record=insert(threeSession(),'sphere',[0,0,1]).record;
  assert.ok(validAdditions(record));
  assert.equal(readLocalThree('one'),null);
  assert.equal(saveLocalThree('one',record),true);
  assert.deepEqual(readLocalThree('one'),record);
  assert.equal(readLocalThree('two'),null);
  fail=true;
  assert.equal(saveLocalThree('one',threeSession().record),false);
  assert.deepEqual(readLocalThree('one'),record);
  for(const key of data.keys()) data.set(key,'{"version":1}');
  assert.equal(readLocalThree('one'),null);
  Reflect.deleteProperty(globalThis,'localStorage');
});

import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { withDrawingSchema, seedDrawingFixture } from './photoDrawingFixture.js';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresAdditionsStore } from '../src/server/db/additionsStore.js';
import { createAdditionsRoutes } from '../src/server/features/additions/routes.js';

test('visitor permission never authorizes additions writes; piece files exclude private files',
  {skip:!process.env.DATABASE_URL},async()=>{
  await withDrawingSchema(process.env.DATABASE_URL!,async(url,pool)=>{
    await migrateDatabase(url);
    const f=await seedDrawingFixture(pool);
    const store=new PostgresAdditionsStore(pool);
    const app=express();app.use(express.json());
    app.use('/api',createAdditionsRoutes(store,{configured:true,
      readUserId:r=>(r as express.Request).get('Authorization')??null,
      lookup:{async findArtistByClerkUserId(id){return {id:id==='owner'?f.owner:f.owner+1,deleted:false};}}
    }));
    const server=app.listen(0,'127.0.0.1');await once(server,'listening');
    const endpoint='http://127.0.0.1:'+(server.address() as AddressInfo).port+'/api/pieces/'+f.slug+'/additions';
    const record=insert(threeSession(),'cube',[0,0,0]).record;
    const save=(who:string,revision:number)=>fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',...(who?{Authorization:who}:{})},body:JSON.stringify({revision,record})});
    try{
      let revision=0;
      for(const setting of ['off','on']){
        await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[writeSetting(f.code,setting,'visitor-editing'),f.version]);
        assert.equal((await save('',revision)).status,401);
        assert.equal((await save('visitor',revision)).status,403);
        assert.equal((await save('owner',revision)).status,200);
        revision++;
        assert.deepEqual((await store.read(f.slug))?.record,record);
      }
      const files=await (await fetch(endpoint+'/files')).json() as {files:{id:string}[]};
      assert.deepEqual(files.files.map(x=>x.id),[f.file]);
    }finally{await new Promise<void>(resolve=>server.close(()=>resolve()));}
  });
});
