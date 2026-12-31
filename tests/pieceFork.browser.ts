import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import express from 'express';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { withDrawingSchema, seedDrawingFixture } from './photoDrawingFixture.js';
import { ForkStore } from '../src/server/db/forkStore.js';
import { createForkRoutes } from '../src/server/features/fork/routes.js';
import { createDrawingRoutes } from '../src/server/features/photo/drawingRoutes.js';
import { PostgresPhotoDrawingStore } from '../src/server/db/photoDrawingStore.js';
import { PostgresWorkspaceStore } from '../src/server/db/workspaceStore.js';
import { PostgresEditorStore } from '../src/server/db/editorStore.js';
import { writeSetting } from '../src/core/pieceRegistry.js';
import { insert, threeSession, addThreeFolder } from '../src/core/threeSession.js';

if (!process.env.DATABASE_URL) throw new Error('A fresh development database is required');
await withDrawingSchema(process.env.DATABASE_URL,async(url,pool)=>{
  await migrateDatabase(url);
  const f=await seedDrawingFixture(pool);
  const visitor=(await pool.query<{id:number}>("INSERT INTO artists(slug,name) VALUES('visitor','Visitor') RETURNING id")).rows[0]!.id;
  let photo=writeSetting(f.code,'on','forking');
  photo=writeSetting(photo,'off','visitor-editing');
  await pool.query('UPDATE piece_versions SET html_code=$1 WHERE id=$2',[photo,f.version]);
  const three=writeSetting(writeSetting('<div id="augmentrart-settings"></div>','3d','piece-kind'),'on','forking');
  const piece=(await pool.query<{id:number}>("INSERT INTO pieces(slug,artist_id,title,status) VALUES('three-fixture',$1,'Three','active') RETURNING id",[f.owner])).rows[0]!.id;
  const version=(await pool.query<{id:number}>('INSERT INTO piece_versions(piece_id,version_number,html_code) VALUES($1,1,$2) RETURNING id',[piece,three])).rows[0]!.id;
  await pool.query('UPDATE pieces SET current_version_id=$1 WHERE id=$2',[version,piece]);
  const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="625"><rect width="800" height="625" fill="#2468ac"/></svg>');
  const objects=new Map<string,Buffer>([['uploads/'+f.file,svg]]);
  const storage={
    async read(n:string){const b=objects.get(n);if(!b)throw new Error('missing');return Readable.from([b]);},
    async put(n:string,b:Buffer){objects.set(n,b);},
    async remove(n:string){objects.delete(n);}
  };
  const readers={configured:true,readUserId:()=> 'visitor',lookup:{async findArtistByClerkUserId(){return {id:visitor,deleted:false};}}};
  const drawings=new PostgresPhotoDrawingStore(pool);
  const workspace=new PostgresWorkspaceStore(pool);
  const editor=new PostgresEditorStore(pool);
  const api=express();
  api.use(express.json({limit:'7mb'}));
  api.use('/api',createForkRoutes(new ForkStore(pool,storage),readers));
  api.use('/api',createDrawingRoutes(drawings,readers));
  api.get('/fixture-workspace',async(_q,r)=>r.json(await workspace.listOwnPieces(visitor)));
  api.get('/fixture-preview/:slug',async(q,r)=>r.json({view:await editor.read(visitor,q.params.slug!),drawing:await drawings.read(q.params.slug!,visitor),
    record:(await pool.query('SELECT x.record FROM piece_additions x JOIN pieces p ON p.id=x.piece_id WHERE p.slug=$1',[q.params.slug])).rows[0]?.record}));
  api.post('/fixture-visibility',async(q,r)=>{
    await pool.query('UPDATE pieces SET status=$1 WHERE id=$2',[q.body.active?'active':'draft',f.piece]); r.json({ok:true});
  });
  api.get('/fixture-piece',(q,r)=>{
    const isPhoto=q.query.kind==='photo';
    r.json({slug:isPhoto?f.slug:'three-fixture',title:isPhoto?'Drawing':'Three',description:'',artist:{slug:'artist',name:'Artist'},
      version:{versionNumber:1,htmlCode:isPhoto?photo:three,cssCode:'',generatedCode:''}});
  });
  api.get('/files/:id',(_q,r)=>r.type('image/svg+xml').send(svg));
  const server=await createServer({configFile:false,resolve:{alias:{'@clerk/react':fileURLToPath(new URL('./pieceFork.clerk.ts',import.meta.url))}},
    plugins:[react(),{name:'fork-fixture',configureServer(vite){
      vite.middlewares.use((req,res,next)=>{
        if (/^\/(api\/|fixture-|files\/)/.test(req.url ?? '')) api(req,res);
        else next();
      });
      vite.middlewares.use((req,res,next)=>{
        if (req.url?.startsWith('/fixture?') || req.url==='/workspace' || req.url?.startsWith('/workspace/piece/')) {
          res.setHeader('Content-Type','text/html');
          res.end('<html><head><script type="module">import R from "/@react-refresh";R.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>t=>t;window.__vite_plugin_react_preamble_installed__=true;</script><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/pieceFork.mount.tsx"></script></body></html>');
        } else next();
      });
    }}],server:{host:'127.0.0.1',port:0}});
  await server.listen();
  const address=server.httpServer!.address(); assert.ok(address && typeof address!=='string');
  const base='http://127.0.0.1:'+address.port;
  const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']});
  try {
    for(const width of [375,1280]) {
      const context=await browser.newContext({viewport:{width,height:900}});
      const page=await context.newPage();
      const record=addThreeFolder(insert(threeSession(),'cube',[1,2,3])).record;
      await page.goto(base+'/fixture?kind=three');
      await page.evaluate(record=>localStorage.setItem('augmentrart:three:visitor:three-fixture',JSON.stringify(record)),record);
      await page.reload();
      await page.getByRole('button',{name:'Fork piece'}).click();
      const link=page.getByRole('link',{name:'Open your fork'}); await link.waitFor();
      const href=await link.getAttribute('href'); assert.ok(href);
      await link.click();
      await page.getByTestId('record').waitFor();
      await page.waitForFunction(()=>document.querySelector('[data-testid=record]')?.textContent?.startsWith('{'));
      const data=JSON.parse(await page.getByTestId('record').innerText());
      assert.deepEqual(data.record,record);
      await page.goto(base+'/workspace');
      await page.getByRole('link',{name:/Fork of Three/}).first().waitFor();
      assert.equal(await page.evaluate(()=>localStorage.getItem('augmentrart:three:visitor:three-fixture')),JSON.stringify(record));
      const drawing={version:1,base:null,marks:[{id:1,kind:'rectangle',points:[{x:10,y:10},{x:100,y:100}],colour:'#ff0000',width:5,hidden:false,erase:[],opacity:60,folderId:'folder-1'}],
        baseErase:[],baseHidden:false,background:{colour:'#123456',opacity:80},folders:[{id:'folder-1',name:'Ink',opacity:70}],rootOrder:['folder-1'],layerOrder:[1]};
      await page.goto(base+'/fixture?kind=photo');
      await page.evaluate(({key,drawing})=>localStorage.setItem(key,JSON.stringify(drawing)),{key:'augmentrart:photo-drawing:'+f.slug+':/files/'+f.file,drawing});
      await page.reload();
      await page.getByText('Your local changes are read-only while visitor editing is off.').waitFor();
      await page.locator('.photo-drawing-canvas').waitFor();
      await page.getByRole('button',{name:'Fork piece'}).click();
      await page.getByRole('link',{name:'Open your fork'}).click();
      await page.getByTestId('record').waitFor();
      await page.waitForFunction(()=>document.querySelector('[data-testid=record]')?.textContent?.startsWith('{'));
      await page.request.post(base+'/fixture-visibility',{data:{active:false}});
      await page.reload();
      await page.locator('.photo-drawing-canvas').waitFor();
      await page.waitForFunction(()=>{
        const c=document.querySelector<HTMLCanvasElement>('.photo-drawing-canvas');
        return c && c.width>100 && c.getContext('2d')!.getImageData(10,10,1,1).data[3]!>0;
      });
      const photoData=JSON.parse(await page.getByTestId('record').innerText());
      for(const key of ['marks','folders','rootOrder','layerOrder','background','baseErase','baseHidden'])
        assert.deepEqual(photoData.drawing[key],drawing[key as keyof typeof drawing]);
      await page.request.post(base+'/fixture-visibility',{data:{active:true}});
      await context.close();
      console.log('Fork browser proof passed at '+width+' px');
    }
  } finally { await browser.close(); await server.close(); }
});
