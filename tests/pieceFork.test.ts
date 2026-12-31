import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { Readable } from 'node:stream';
import { readSetting, writeSetting, isAiSettingChangeAllowed } from '../src/core/pieceRegistry.js';
import { insert, threeSession, addThreeFolder } from '../src/core/threeSession.js';
import { ForkStore } from '../src/server/db/forkStore.js';
import { createForkRoutes } from '../src/server/features/fork/routes.js';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresEditorStore } from '../src/server/db/editorStore.js';
import { PostgresPhotoDrawingStore } from '../src/server/db/photoDrawingStore.js';
import { withDrawingSchema, seedDrawingFixture } from './photoDrawingFixture.js';

test('forking defaults off and cannot be changed by AI',()=>{
  const html='<div id="augmentrart-settings"></div>';
  const on=writeSetting(html,'on','forking');
  assert.equal(readSetting(html,'forking'),'off');
  assert.equal(readSetting(on,'forking'),'on');
  assert.equal(isAiSettingChangeAllowed(html,on),false);
  assert.equal(isAiSettingChangeAllowed(on,writeSetting(on,'off','forking')),false);
});

test('fork permissions, independent structured records and file ownership', {skip:!process.env.DATABASE_URL},async()=>{
  await withDrawingSchema(process.env.DATABASE_URL!,async(url,pool)=>{
    await migrateDatabase(url);
    const f=await seedDrawingFixture(pool);
    const visitor=(await pool.query<{id:number}>("INSERT INTO artists(slug,name) VALUES('fork-visitor','Visitor') RETURNING id")).rows[0]!.id;
    const objects=new Map<string,Buffer>([['uploads/'+f.file,Buffer.from('photo')],['uploads/'+f.second,Buffer.from('other')]]);
    const storage={
      async read(name:string){ const b=objects.get(name); if(!b) throw new Error('missing'); return Readable.from([b]); },
      async put(name:string,b:Buffer){objects.set(name,b);},
      async remove(name:string){objects.delete(name);}
    };
    const app=express(); app.use(express.json({limit:'7mb'}));
    app.use(createForkRoutes(new ForkStore(pool,storage),{configured:true,
      readUserId:r=>(r as express.Request).get('Authorization')??null,
      lookup:{async findArtistByClerkUserId(id){return {id:id==='owner'?f.owner:visitor,deleted:false};}}}));
    const server=app.listen(0,'127.0.0.1'); await once(server,'listening');
    const endpoint='http://127.0.0.1:'+ (server.address() as AddressInfo).port+'/pieces/'+f.slug+'/fork';
    const post=(who:string,body:unknown={})=>fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',...(who?{Authorization:who}:{})},body:JSON.stringify(body)});
    try {
      assert.equal((await post('')).status,401);
      assert.equal((await post('visitor')).status,403);
      let html=writeSetting(f.code,'on','forking');
      await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[html,f.version]);
      await pool.query("UPDATE pieces SET status='draft' WHERE id=$1",[f.piece]);
      assert.equal((await post('visitor')).status,404);
      await pool.query("UPDATE pieces SET status='active' WHERE id=$1",[f.piece]);
      const response=await post('visitor'); assert.equal(response.status,201);
      const {slug}=await response.json() as {slug:string};
      const editor=new PostgresEditorStore(pool);
      const fork=await editor.read(visitor,slug); assert.ok(fork);
      assert.equal(fork.piece.status,'draft');
      assert.match(fork.version.htmlCode,/photo-piece/);
      assert.ok(!fork.version.htmlCode.includes(f.file));
      const file=(await pool.query<{id:string;object_name:string}>('SELECT id,object_name FROM files WHERE artist_id=$1',[visitor])).rows[0]!;
      assert.ok(file); assert.ok(objects.has(file.object_name));
      assert.ok(fork.version.htmlCode.includes(file.id));
      await pool.query("UPDATE pieces SET status='draft' WHERE id=$1",[f.piece]);
      assert.equal((await editor.read(visitor,slug))?.version.htmlCode,fork.version.htmlCode);
      assert.ok(objects.has(file.object_name));
      // A separate code piece carries the viewer's full addition record.
      html=writeSetting('<div id="augmentrart-settings"></div>','on','forking');
      await pool.query("UPDATE pieces SET status='active' WHERE id=$1",[f.piece]);
      await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[html,f.version]);
      let session=insert(threeSession(),'cube',[1,2,3]);
      session=addThreeFolder(session);
      const record=session.record;
      const r=await post('visitor',{record}); assert.equal(r.status,201);
      const newSlug=(await r.json() as {slug:string}).slug;
      const saved=(await pool.query<{record:unknown}>('SELECT x.record FROM piece_additions x JOIN pieces p ON p.id=x.piece_id WHERE p.slug=$1',[newSlug])).rows[0]!.record;
      assert.deepEqual(saved,record);
      // Old visitor-attributed rows remain readable after the permission change.
      await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[writeSetting(f.code,'on','forking'),f.version]);
      await pool.query(`INSERT INTO photo_drawings(piece_id,photo_file_id,png,revision,artist_id,marks)
        VALUES($1,$2,$3,1,$4,'[]')`,[f.piece,f.file,Buffer.alloc(0),visitor]);
      const drawings=new PostgresPhotoDrawingStore(pool);
      const legacy=await drawings.read(f.slug,visitor);
      assert.equal(legacy?.revision,1);
      assert.deepEqual(legacy?.marks,[]);
      assert.equal(legacy?.owner,false);
      const local={base:null,marks:[{id:1,kind:'line',points:[{x:1,y:2},{x:30,y:40}],colour:'#123456',
        width:4,hidden:false,erase:[],opacity:55,folderId:'folder-1'}],baseErase:[],baseHidden:false,
        background:{colour:'#abcdef',opacity:40},folders:[{id:'folder-1',name:'Ink',opacity:60}],
        rootOrder:['folder-1'],layerOrder:[1]};
      const photoFork=await post('visitor',{drawing:local});
      assert.equal(photoFork.status,201);
      const photoSlug=(await photoFork.json() as {slug:string}).slug;
      const copied=await drawings.read(photoSlug,visitor);
      assert.ok(copied?.owner);
      for (const key of ['marks','baseErase','baseHidden','background','folders','rootOrder','layerOrder'] as const)
        assert.deepEqual(copied[key],local[key]);
      const drawing={png:Buffer.alloc(0),base:'none' as const,marks:[],baseErase:[],baseHidden:false,background:{colour:'#ffffff',opacity:100}};
      assert.equal(await drawings.save(f.slug,visitor,1,drawing,f.file),'forbidden');
      assert.equal(await drawings.save(f.slug,f.owner,1,drawing,f.file),'saved');
    } finally { await new Promise<void>(resolve=>server.close(()=>resolve())); }
  });
});
