import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { Readable } from 'node:stream';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { modelProblem } from '../src/core/gltfAssets.js';
import { threeSession, insertAsset, changeThree, copyThree, pasteThree, historyThree } from '../src/core/threeSession.js';
import { validAdditions, type AdditionRecord } from '../src/core/pieceAdditions.js';
import { uploadDeleteWarning } from '../src/core/uploadRules.js';
import { PostgresAdditionsStore } from '../src/server/db/additionsStore.js';
import { PostgresFileStore } from '../src/server/db/fileStore.js';
import { createFileRoutes, createUploadRoutes } from '../src/server/features/uploads/routes.js';
import { createAdditionsRoutes } from '../src/server/features/additions/routes.js';
import { downloadFileIds } from '../src/server/features/download/routes.js';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { withDrawingSchema, seedDrawingFixture } from './photoDrawingFixture.js';
import { createApp } from '../src/server/app.js';
import type { Store } from '../src/server/db/store.js';
import type { EditorView } from '../src/server/db/editorStore.js';

test('asset records preserve ratios, history and copies',()=>{
  let s=insertAsset(threeSession(),'image','a'.repeat(32),'Image',[0,0,0],2);
  assert.deepEqual(s.record.objects[0]!.size,[2,1,1]);
  s=insertAsset(s,'model','b'.repeat(32),'Model',[0,0,1]);
  s=changeThree(s,o=>({...o,opacity:35,rotation:[1,2,3]}));
  s=pasteThree(copyThree(s));
  assert.equal(s.record.objects[2]!.fileId,'b'.repeat(32));
  assert.ok(validAdditions(s.record));
  assert.deepEqual(historyThree(historyThree(s),true).record,s.record);
});
test('model inspection names unsupported required compression in glTF and GLB',()=>{
  const json=Buffer.from(JSON.stringify({asset:{version:'2.0'},extensionsRequired:['VENDOR_mesh_compression']}));
  const glb=Buffer.alloc(20+json.length);
  glb.write('glTF'); glb.writeUInt32LE(2,4); glb.writeUInt32LE(glb.length,8);
  glb.writeUInt32LE(json.length,12); glb.write('JSON',16); json.copy(glb,20);
  for (const bytes of [json,glb]) {
    const ab=Uint8Array.from(bytes).buffer;
    assert.match(modelProblem(ab)!,/VENDOR_mesh_compression/);
  }
  assert.match(modelProblem(new TextEncoder().encode('{"asset":{"version":"2.0"},"extensionsUsed":["VENDOR_mesh_compression"]}').buffer)!,/VENDOR_mesh_compression/);
  assert.equal(modelProblem(new TextEncoder().encode('{"asset":{"version":"2.0"},"extensionsRequired":["KHR_draco_mesh_compression","EXT_meshopt_compression","KHR_texture_basisu"]}').buffer),null);
});

test('bundled decoder files are served with cross-origin access',async()=>{
  const server=createApp({} as Store).listen(0,'127.0.0.1'); await once(server,'listening');
  const base='http://127.0.0.1:'+(server.address() as AddressInfo).port+'/vendor/three-decoders/';
  try {
    for (const path of ['draco/draco_wasm_wrapper.js','draco/draco_decoder.wasm','basis/basis_transcoder.js','basis/basis_transcoder.wasm']) {
      const response=await fetch(base+path);
      assert.equal(response.status,200);
      assert.equal(response.headers.get('access-control-allow-origin'),'*');
      const bytes=Buffer.from(await response.arrayBuffer());
      assert.ok(bytes.length>100);
      if (path.endsWith('.wasm')) assert.equal(bytes.subarray(0,4).toString('hex'),'0061736d');
    }
  } finally { await new Promise<void>(resolve=>server.close(()=>resolve())); }
});

test('record-only files obey public access, library warnings, download and save checks', {skip:!process.env.DATABASE_URL}, async()=>{
  await withDrawingSchema(process.env.DATABASE_URL!,async(url,pool)=>{
    await migrateDatabase(url);
    const {owner,slug,piece}=await seedDrawingFixture(pool);
    const id='a'.repeat(32), draft='b'.repeat(32), other='c'.repeat(32);
    const artist=(await pool.query<{id:number}>("INSERT INTO artists (slug,name) VALUES ('other','Other') RETURNING id")).rows[0]!.id;
    for (const [key,who,ready] of [[id,owner,true],[draft,owner,false],[other,artist,true]] as const)
      await pool.query("INSERT INTO files (id,artist_id,object_name,role,content_type,size_bytes,original_name,title,alt_text,confirmed_at) VALUES ($1,$2,$1,'image','image/png',1,'x.png','Asset','Asset',CASE WHEN $3 THEN NOW() ELSE NULL END)",[key,who,ready]);
    const files=new PostgresFileStore(pool), additions=new PostgresAdditionsStore(pool);
    const readers={configured:true,readUserId:(req:unknown)=>(req as express.Request).get('Authorization')??null,
      lookup:{async findArtistByClerkUserId(){return {id:owner,deleted:false};}}};
    const storage={async put(){},async remove(){},async read(){return Readable.from([Buffer.from('x')]);}};
    const app=express(); app.use(express.json());
    app.use(createFileRoutes(files,storage,'test-secret'));
    app.use('/api',createAdditionsRoutes(additions,readers));
    app.use('/api',createUploadRoutes(files,storage,readers,'test-secret'));
    const server=app.listen(0,'127.0.0.1'); await once(server,'listening');
    const base='http://127.0.0.1:'+(server.address() as AddressInfo).port;
    const record=(fileId:string):AdditionRecord=>insertAsset(threeSession(),'image',fileId,'Asset',[0,0,0]).record;
    const save=(fileId:string,revision:number)=>fetch(base+'/api/pieces/'+slug+'/additions',{method:'POST',
      headers:{Authorization:'owner','Content-Type':'application/json'},body:JSON.stringify({revision,record:record(fileId)})});
    const serve=(key:string)=>fetch(base+'/files/'+key);
    try {
      for (const key of [other,draft]) {
        const response=await save(key,0);
        assert.equal(response.status,400); assert.deepEqual(await response.json(),{error:'invalid_additions'});
      }
      assert.equal((await save(id,0)).status,200);
      assert.equal((await serve(id)).status,200);
      const listed=await files.listLibrary(owner,{ids:[id]});
      assert.equal(listed.files[0]!.usedIn[0]!.slug,slug);
      assert.match(uploadDeleteWarning(listed.files[0]!.usedIn),/Drawing/);
      const view={piece:{slug},version:{htmlCode:'',cssCode:'',generatedCode:''}} as EditorView;
      assert.ok(downloadFileIds(view,(await additions.read(slug))!.record).has(id));
      await pool.query("UPDATE pieces SET status='draft' WHERE id=$1",[piece]);
      const after=await serve(id); assert.equal(after.status,404); assert.deepEqual(await after.json(),{error:'not_found'});
      await pool.query("UPDATE pieces SET status='archived' WHERE id=$1",[piece]);
      assert.equal((await serve(id)).status,404);
    } finally { await new Promise<void>(resolve=>server.close(()=>resolve())); }
  });
});
