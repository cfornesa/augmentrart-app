// One browser proof run, against one fresh database supplied by the caller.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createServer as probeServer } from 'node:net';
import { readFile, mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'esbuild';
import { createServer as createViteServer, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { Pool } from 'pg';
import { setupDatabase } from '../src/server/db/setup.js';
import { PostgresAdditionsStore } from '../src/server/db/additionsStore.js';
import { PostgresThumbnailStore } from '../src/server/db/thumbnailStore.js';
import type { AdditionRecord } from '../src/core/pieceAdditions.js';

assert.ok(process.env.DATABASE_URL);
await setupDatabase();
const pool = new Pool({connectionString:process.env.DATABASE_URL});
const dir = await mkdtemp(join(tmpdir(),'additions-browser-'));
const globalThree = (await build({stdin:{contents:'export * from "three"',resolveDir:process.cwd()},bundle:true,format:'iife',globalName:'THREE',write:false})).outputFiles[0]!.text;
const moduleThree = (await build({stdin:{contents:`import * as T from "three";
 const s=new T.Scene(),r=new T.WebGLRenderer({preserveDrawingBuffer:true}),c=new T.PerspectiveCamera(50,1,.1,100);
 s.add(new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0x2244aa})));window.fixtureScene=s;c.position.z=5;document.body.append(r.domElement);r.setSize(innerWidth,innerHeight);r.setAnimationLoop(()=>r.render(s,c));`,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0]!.text;
const aframe = await readFile('node_modules/aframe/dist/aframe-v1.8.0.min.js');
const fixtureServer = createServer((req,res) => {
  res.setHeader('Access-Control-Allow-Origin','*'); res.setHeader('Content-Type','text/javascript');
  res.end(req.url === '/aframe' ? aframe : req.url === '/global' ? globalThree : moduleThree);
});
await new Promise<void>(resolve => fixtureServer.listen(0,'127.0.0.1',resolve));
const fixtureAddress = fixtureServer.address(); assert.ok(fixtureAddress && typeof fixtureAddress !== 'string');
const fixtureUrl = 'http://127.0.0.1:' + fixtureAddress.port;
const port = await new Promise<number>(resolve => {
  const probe = probeServer(); probe.listen(0,'127.0.0.1',() => {
    const a = probe.address(); assert.ok(a && typeof a !== 'string'); probe.close(() => resolve(a.port));
  });
});
const origin = 'http://127.0.0.1:' + port;
let server: ReturnType<typeof spawn> | undefined;
let vite: ViteDevServer | undefined;
const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
const record: AdditionRecord = {version:1,folders:[],rootOrder:['sphere','cube','box'],objects:
  (['sphere','cube','box'] as const).map((kind,i) => ({id:kind,kind,name:kind,position:[(i-1)*1.2,0,0],
    rotation:[0,0,0],size:kind === 'box' ? [1,.6,1] : [1,1,1],colour:'#ff0000',opacity:100,hidden:false,folderId:null}))};
const positions = Buffer.from(new Float32Array([-1,-1,0,1,-1,0,0,1,0]).buffer).toString('base64');
const gltf = Buffer.from(JSON.stringify({asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],
  meshes:[{primitives:[{attributes:{POSITION:0}}]}],buffers:[{uri:'data:application/octet-stream;base64,'+positions,byteLength:36}],
  bufferViews:[{buffer:0,byteLength:36}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3',min:[-1,-1,0],max:[1,1,0]}]})).toString('base64');
const kinds = ['aframe','global','module','model','empty'] as const;
try {
  const artistIds: number[] = [];
  for (const kind of kinds) {
    const artist = (await pool.query<{id:number}>('INSERT INTO artists (slug,name) VALUES ($1,$2) RETURNING id',['add-'+kind,kind])).rows[0]!.id;
    artistIds.push(artist);
    const html = kind === 'aframe' ? `<script src="${fixtureUrl}/aframe"></script><a-scene embedded style="width:100vw;height:100vh"><a-camera position="0 0 5"></a-camera><a-box position="0 0 -2" color="#2244aa"></a-box></a-scene>`
      : kind === 'global' ? `<script src="${fixtureUrl}/global"></script><script>
        const s=new THREE.Scene(),r=new THREE.WebGLRenderer({preserveDrawingBuffer:true}),c=new THREE.PerspectiveCamera(50,1,.1,100);
        s.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial({color:0x2244aa})));window.fixtureScene=s;c.position.z=5;document.body.append(r.domElement);r.setSize(innerWidth,innerHeight);r.setAnimationLoop(()=>r.render(s,c));</script>`
      : kind === 'module' ? `<script type="module" src="${fixtureUrl}/module"></script>`
      : kind === 'model' ? `<script src="${origin}/vendor/model-viewer.min.js"></script><model-viewer style="width:100vw;height:100vh" src="data:model/gltf+json;base64,${gltf}"></model-viewer>`
      : '<div style="width:100vw;height:100vh;background:#222">Fixture</div>';
    const piece = (await pool.query<{id:number}>(
      "INSERT INTO pieces (slug,artist_id,title,status) VALUES ($1,$2,$3,'active') RETURNING id",['add-'+kind,artist,kind])).rows[0]!.id;
    const version = (await pool.query<{id:number}>(
      'INSERT INTO piece_versions (piece_id,version_number,html_code) VALUES ($1,1,$2) RETURNING id',[piece,html])).rows[0]!.id;
    await pool.query('UPDATE pieces SET current_version_id=$1 WHERE id=$2',[version,piece]);
  }
  server = spawn(process.execPath,['--import','tsx','src/server/index.ts'],{env:{...process.env,PORT:String(port),FILE_STORE_DIR:dir,AI_STUB:'1'},stdio:['ignore','pipe','inherit']});
  await new Promise<void>((resolve,reject) => {
    const timer = setTimeout(() => reject(new Error('server startup timeout')),15000);
    server!.stdout!.on('data',chunk => {if(String(chunk).includes('listening')){clearTimeout(timer);resolve();}});
    server!.once('exit',code => {clearTimeout(timer);reject(new Error('server exit '+code));});
  });
  vite = await createViteServer({configFile:false,plugins:[react()],resolve:{alias:{
    '@clerk/react':fileURLToPath(new URL('./additions.clerk.ts',import.meta.url))
  }},server:{host:'127.0.0.1',port:0,strictPort:true,proxy:{'/api':origin,'/vendor':origin,'/files':origin}}});
  await vite.listen();
  const address = vite.httpServer!.address(); assert.ok(address && typeof address !== 'string');
  const ui = 'http://127.0.0.1:' + address.port;
  const store = new PostgresAdditionsStore(pool);
  async function capture(page: import('@playwright/test').Page) {
    return page.evaluate(() => new Promise<string>((resolve,reject) => {
      const frame = document.querySelector('iframe.piece-frame') as HTMLIFrameElement;
      const request = crypto.randomUUID();
      const timer = setTimeout(() => reject(new Error('capture timeout')),15000);
      function receive(e: MessageEvent) {
        if (e.source !== frame.contentWindow || e.data?.type !== 'augmentrart:thumbnail' || e.data.request !== request) return;
        clearTimeout(timer); window.removeEventListener('message',receive);
        if (!e.data.image) reject(new Error(e.data.cause)); else resolve(e.data.image);
      }
      window.addEventListener('message',receive);
      frame.contentWindow!.postMessage({type:'augmentrart:capture',request,view:true,placed:false},'*');
    }));
  }
  async function redPixels(page: import('@playwright/test').Page, data: string) {
    return page.evaluate(async url => {
      const img = new Image(); img.src=url; await img.decode();
      const c=document.createElement('canvas'); c.width=img.width; c.height=img.height;
      const ctx=c.getContext('2d')!; ctx.drawImage(img,0,0);
      const pixels=ctx.getImageData(0,0,c.width,c.height).data;
      let count=0; for(let n=0;n<pixels.length;n+=4) if(pixels[n]!>180 && pixels[n+1]!<90 && pixels[n+2]!<90 && pixels[n+3]!>100) count++;
      return count;
    },data);
  }
  for (const [i,kind] of kinds.entries()) {
    for (const width of [375,1280]) {
      const page = await browser.newPage({viewport:{width,height:800}});
      await page.addInitScript('window.__name = function(value){return value}');
      try {
        const slug = 'add-'+kind;
        await page.goto(ui+'/view/'+slug);
        const frame = page.frameLocator('iframe.piece-frame');
        await frame.locator('body').waitFor({state:'attached'});
        if (kind === 'aframe') await frame.locator('a-scene canvas').waitFor({state:'attached',timeout:15000});
        if (kind === 'global' || kind === 'module') await frame.locator('canvas').first().waitFor({state:'attached',timeout:15000});
        await page.waitForTimeout(1000);
        if (width === 375) {
          assert.equal(await frame.locator('canvas[data-augmentrart-additions]').count(),0);
          const original = await capture(page);
          const originalRed = await redPixels(page,original);
          const version = (await pool.query<{id:number}>('SELECT current_version_id AS id FROM pieces WHERE slug=$1',[slug])).rows[0]!.id;
          // The standing capture rule creates the first thumbnail.
          const bytes = Buffer.from(original.split(',')[1]!,'base64');
          const id = (i+1).toString(16).padStart(32,'0'), objectName = 'uploads/'+id+'.png';
          await mkdir(join(dir,'uploads'),{recursive:true}); await writeFile(join(dir,objectName),bytes);
          assert.ok(await new PostgresThumbnailStore(pool).save(version,{id,artistId:artistIds[i]!,objectName,role:'image',contentType:'image/png',sizeBytes:bytes.length,originalName:'Thumbnail'},false));
          assert.deepEqual(await store.save(slug,artistIds[i]!,0,record),'capture_required');
          // Capture the proposed record in the same sandbox, then replace the thumbnail atomically.
          const api = await page.request.get(origin+'/api/pieces/'+slug);
          const piece = (await api.json()).piece;
          const {buildPieceDocument} = await import('../src/core/pieceDocument.js');
          const srcdoc = buildPieceDocument({title:kind,version:piece.version,additions:record,thumbnailCapture:true});
          await page.locator('iframe.piece-frame').evaluate((el,doc) => { (el as HTMLIFrameElement).srcdoc=doc; },srcdoc);
          await page.waitForTimeout(1200);
          const changed = await capture(page);
          assert.notEqual(changed,original,kind+' thumbnail changes');
          assert.ok(await redPixels(page,changed) > originalRed + 10,kind+' thumbnail contains added red primitives');
          const png = Buffer.from(changed.split(',')[1]!,'base64');
          const nextId = (i+10).toString(16).padStart(32,'0');
          await writeFile(join(dir,'uploads',nextId+'.png'),png);
          const result = await store.save(slug,artistIds[i]!,0,record,{id:nextId,artistId:artistIds[i]!,
            objectName:'uploads/'+nextId+'.png',role:'image',contentType:'image/png',sizeBytes:png.length,originalName:'Thumbnail'});
          assert.deepEqual(result,{revision:1,usedThumbnail:true});
          assert.equal(await new PostgresThumbnailStore(pool).reference(version,artistIds[i]!),nextId);
          assert.equal(await store.save(slug,artistIds[i]!,0,record),'stale');
        }
        async function verifyFrame(selector: string) {
          const f = page.frameLocator(selector);
          if (kind === 'aframe') {
            await f.locator('a-scene').waitFor();
            await page.waitForFunction(() => true);
            await f.locator('a-scene').evaluate(el => new Promise<void>((resolve,reject) => {
              const scene = el as unknown as {object3D?: {children: {userData: {augmentrartAdditions?:boolean}}[]}};
              const poll=()=>scene.object3D?.children.some(c=>c.userData.augmentrartAdditions && (c as unknown as {children:unknown[]}).children.length === 3) ? resolve() : setTimeout(poll,50);
              setTimeout(()=>reject(new Error('A-Frame host timeout')),10000); poll();
            }));
          } else if (kind === 'global') {
            await f.locator('canvas').first().evaluate(el => new Promise<void>((resolve,reject) => {
              const w=el.ownerDocument.defaultView as unknown as {fixtureScene?: {children: {userData: {augmentrartAdditions?:boolean}}[]}};
              const poll=()=>w.fixtureScene?.children.some(c=>c.userData.augmentrartAdditions && (c as unknown as {children:unknown[]}).children.length === 3) ? resolve() : setTimeout(poll,50);
              setTimeout(()=>reject(new Error('global host timeout')),10000);poll();
            }));
          } else await f.locator('canvas[data-augmentrart-additions="layer"]').waitFor();
        }
        for (const path of ['/piece/'+slug,'/view/'+slug,'/view/'+slug+'?form=immersive','/embed/'+slug]) {
          await page.goto(ui+path);
          await verifyFrame('iframe.piece-frame');
        }
        await page.goto(ui+'/room?artist=add-'+kind);
        await page.locator('.room-scene iframe').first().waitFor({state:'attached',timeout:15000});
        await verifyFrame('.room-scene iframe');
        await page.goto(ui+'/artist/add-'+kind+'/wall');
        await page.locator('.artist-wall__surface iframe').first().waitFor({state:'attached',timeout:15000});
        await verifyFrame('.artist-wall__surface iframe');
        console.log(kind,width,'page /view immersive room wall embed and thumbnail passed');
      } finally { await page.close(); }
    }
  }
} finally {
  server?.kill(); await vite?.close(); await browser.close(); await pool.end(); await new Promise<void>(r=>fixtureServer.close(()=>r()));
}
