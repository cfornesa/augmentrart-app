// Run with one fresh disposable DATABASE_URL.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { setupDatabase } from '../src/server/db/setup.js';
import { PostgresEditorStore } from '../src/server/db/editorStore.js';
import { PostgresAdditionsStore } from '../src/server/db/additionsStore.js';
import { PostgresThumbnailStore } from '../src/server/db/thumbnailStore.js';
import type { AdditionRecord } from '../src/core/pieceAdditions.js';

assert.ok(process.env.DATABASE_URL);
await setupDatabase();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const editor = new PostgresEditorStore(pool);
const additions = new PostgresAdditionsStore(pool);
const thumbnails = new PostgresThumbnailStore(pool);
const artist = (await pool.query<{id:number}>("INSERT INTO artists(slug,name) VALUES ('thumb-artist','Artist') RETURNING id")).rows[0]!.id;
const record: AdditionRecord = { version:1, folders:[], rootOrder:['red'], objects:[{
  id:'red',kind:'cube',name:'Red cube',position:[0,0,0],rotation:[0,0,0],size:[1,1,1],
  colour:'#ff0000',opacity:100,hidden:false,folderId:null
}] };
const files = new Map<string, Buffer>();
const {build}=await import('esbuild');
const three=(await build({stdin:{contents:'export * from "three"',resolveDir:process.cwd()},bundle:true,format:'iife',globalName:'THREE',write:false})).outputFiles[0]!.text;
const server = await createServer({configFile:false,plugins:[react(),{name:'fixture',configureServer(vite) {
  vite.middlewares.use(async (req,res,next) => {
    const path = req.url?.split('?')[0] ?? '';
    const json = (value:unknown) => { res.setHeader('Content-Type','application/json'); res.end(JSON.stringify(value)); };
    const body = async () => { const chunks:Buffer[]=[]; for await (const c of req) chunks.push(Buffer.from(c)); return Buffer.concat(chunks); };
    try {
      if (path === '/fixture') {res.setHeader('Content-Type','text/html');res.end('<script type="module">import R from "/@react-refresh";R.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>t=>t;window.__vite_plugin_react_preamble_installed__=true;import("/tests/versionThumbnail.mount.tsx");</script><div id="root"></div>');}
      else if (path === '/fixture-three.js') {res.setHeader('Content-Type','application/javascript');res.end(three);}
      else if (path === '/vendor/additions-host.js') {
        const { build } = await import('esbuild');
        const result = await build({stdin:{contents:"import './src/web/features/additions/host.ts'",resolveDir:process.cwd()},bundle:true,format:'iife',write:false});
        res.setHeader('Content-Type','application/javascript');res.end(result.outputFiles[0]!.text);
      } else if (path === '/api/ai/status') json({configured:false});
      else if (path === '/api/editor/pieces/fixture/versions' && req.method === 'POST') {
        const data = JSON.parse((await body()).toString());
        json(await editor.save(artist,'fixture',data.baseVersionId,data,undefined,data.mediaRefs));
      } else if (path === '/api/editor/pieces/fixture') json(await editor.read(artist,'fixture'));
      else if (path === '/api/pieces/fixture/additions') json(await additions.read('fixture',artist));
      else if (path.startsWith('/api/thumbnails/') && req.method === 'POST') {
        const bytes = await body(), id=randomBytes(16).toString('hex'), version=Number(path.split('/').at(-1));
        const saved=await thumbnails.save(version,{id,artistId:artist,objectName:'uploads/'+id+'.png',role:'image',contentType:'image/png',sizeBytes:bytes.length,originalName:'Thumbnail'},false);
        assert.ok(saved); files.set(id,bytes); json({id});
      } else if (path.startsWith('/api/thumbnails/')) json({url:null});
      else next();
    } catch (error) { console.error(error); res.statusCode=500; json({error:'fixture_error'}); }
  });
}}],resolve:{alias:{'@clerk/react':fileURLToPath(new URL('./versionThumbnail.clerk.ts',import.meta.url))}},server:{host:'127.0.0.1',port:0}});
const browser = await chromium.launch({args:['--enable-unsafe-swiftshader'], ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {})});
try {
  await server.listen();
  const address=server.httpServer!.address(); assert.ok(address && typeof address !== 'string');
  const origin='http://127.0.0.1:'+address.port;
  const results: {kind:string;red:number}[]=[];
  for (const kind of ['scene','layer']) {
    // Each iteration uses its own piece identity, while the editor URL remains fixture.
    const html=kind==='scene' ? '<script src="/fixture-three.js"></script><script>const s=new THREE.Scene(),r=new THREE.WebGLRenderer({preserveDrawingBuffer:true}),c=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,100);c.position.z=5;document.body.append(r.domElement);r.setSize(innerWidth,innerHeight);r.setAnimationLoop(()=>r.render(s,c));</script>' : '<div style="position:fixed;inset:0;background:#2244aa"></div>';
    await pool.query("INSERT INTO pieces(slug,artist_id,title,status) VALUES ('fixture',$1,'Fixture','draft')",[artist]);
    const piece=(await pool.query<{id:number}>("SELECT id FROM pieces WHERE slug='fixture'")).rows[0]!.id;
    const version=(await pool.query<{id:number}>('INSERT INTO piece_versions(piece_id,version_number,html_code) VALUES ($1,1,$2) RETURNING id',[piece,html])).rows[0]!.id;
    await pool.query('UPDATE pieces SET current_version_id=$1 WHERE id=$2',[version,piece]);
    assert.deepEqual(await additions.save('fixture',artist,0,record),{revision:1,usedThumbnail:false});
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    page.on('pageerror',error=>console.error('Browser error:',error.message));
    page.on('response',response=>{if(response.status()>=400) console.error('HTTP',response.status(),response.url());});
    await page.goto(origin+'/fixture');
    await page.getByLabel('HTML code').fill(html+'<!-- new version -->');
    await page.getByRole('button',{name:'Save',exact:true}).click();
    await page.waitForFunction(()=>document.body.textContent?.includes('Saved as version 2.'));
    await page.waitForFunction(()=>true);
    let id:string|null=null;
    for(let i=0;i<200 && !id;i++) {
      id=(await pool.query<{thumbnail_file_id:string|null}>('SELECT v.thumbnail_file_id FROM pieces p JOIN piece_versions v ON v.id=p.current_version_id WHERE p.id=$1',[piece])).rows[0]?.thumbnail_file_id ?? null;
      if(!id) await new Promise(resolve=>setTimeout(resolve,100));
    }
    assert.ok(id,'new version thumbnail stored');
    const bytes=files.get(id); assert.ok(bytes);
    const red=await page.evaluate(async data=>{
      const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
      const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
      const ctx=canvas.getContext('2d')!;ctx.drawImage(image,0,0);
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;let count=0;
      for(let i=0;i<pixels.length;i+=4) if(pixels[i]!>180 && pixels[i+1]!<90 && pixels[i+2]!<90 && pixels[i+3]!>100) count++;
      return count;
    },bytes.toString('base64'));
    results.push({kind,red});
    await page.close();
    // Preserve all data, using a distinct slug for the next fixture.
    await pool.query("UPDATE pieces SET slug='fixture-' || id WHERE id=$1",[piece]);
  }
  console.log('Stored thumbnail red pixels:',results);
  for(const result of results) assert.ok(result.red>10,result.kind+' stored thumbnail must contain the red placed cube');
} finally {await browser.close();await server.close();await pool.end();}
