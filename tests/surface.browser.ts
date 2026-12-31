// Run against a fresh disposable database. Exercises the real public routes and screens.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from '@playwright/test';
import { createServer as viteServer, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import { Pool } from 'pg';
import { migrateDatabase } from '../src/server/db/migrate.js';
import { PostgresSurfaceStore } from '../src/server/db/surfaceStore.js';
import { p5Template } from '../src/core/templates/p5.js';
import { c2Template } from '../src/core/templates/c2.js';
import { svgTemplate } from '../src/core/templates/svg.js';
import { SURFACE_CANVAS, type SurfaceRecord } from '../src/core/pieceSurface.js';

assert.ok(process.env.DATABASE_URL);
const pool=new Pool({connectionString:process.env.DATABASE_URL});
const browser=await chromium.launch();
let server: ReturnType<typeof spawn>|undefined, vite: ViteDevServer|undefined;
const dir=join(tmpdir(),'surface-proof-'+process.pid);
await mkdir(join(dir,'uploads'),{recursive:true});
const port=await new Promise<number>(resolve=>{
  const probe=createServer(); probe.listen(0,'127.0.0.1',()=>{
    const a=probe.address(); assert.ok(a && typeof a!=='string'); probe.close(()=>resolve(a.port));
  });
});
const origin='http://127.0.0.1:'+port;
const record:SurfaceRecord={version:1,canvas:SURFACE_CANVAS,marks:[{id:1,kind:'pencil',
  points:[{x:800,y:600}],colour:'#ff0000',width:80,hidden:false,erase:[]}],
  folders:[],layerOrder:[1],rootOrder:[1],background:{colour:'#ffffff',opacity:0},baseErase:[],baseHidden:false};
try {
  await migrateDatabase(); await migrateDatabase();
  const imagePage=await browser.newPage();
  const png=await imagePage.evaluate(()=>{
    const c=document.createElement('canvas'); c.width=800;c.height=600;
    const ctx=c.getContext('2d')!;ctx.fillStyle='#ff0000';ctx.beginPath();ctx.arc(400,300,40,0,Math.PI*2);ctx.fill();
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await imagePage.close();
  const store=new PostgresSurfaceStore(pool);
  const fixtures=[['p5',p5Template],['c2',c2Template],['svg',svgTemplate],
    ['html',{htmlCode:'<main style="height:100vh;background:#123456">Plain</main>',cssCode:'',generatedCode:''}]] as const;
  for (const [kind,code] of fixtures) {
    const artist=(await pool.query<{id:number}>('INSERT INTO artists(slug,name) VALUES($1,$2) RETURNING id',['surface-'+kind,kind])).rows[0]!.id;
    const piece=(await pool.query<{id:number}>("INSERT INTO pieces(slug,artist_id,title,status) VALUES($1,$2,$3,'active') RETURNING id",['surface-'+kind,artist,kind])).rows[0]!.id;
    const version=(await pool.query<{id:number}>('INSERT INTO piece_versions(piece_id,version_number,html_code,css_code,generated_code) VALUES($1,1,$2,$3,$4) RETURNING id',
      [piece,code.htmlCode+"<script>addEventListener('click',()=>parent.postMessage({type:'proof-click'},'*'))</script>",code.cssCode,code.generatedCode])).rows[0]!.id;
    await pool.query('UPDATE pieces SET current_version_id=$1 WHERE id=$2',[version,piece]);
    assert.deepEqual(await store.save('surface-'+kind,artist,0,record,Buffer.from(png,'base64')),{revision:1,usedThumbnail:false});
  }
  server=spawn(process.execPath,['--import','tsx','src/server/index.ts'],{env:{...process.env,PORT:String(port),FILE_STORE_DIR:dir,AI_STUB:'1'},stdio:['ignore','pipe','inherit']});
  await new Promise<void>((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('server timeout')),15000);
    server!.stdout!.on('data',d=>{if(String(d).includes('listening')){clearTimeout(timer);resolve();}});
    server!.once('exit',n=>{clearTimeout(timer);reject(new Error('server exit '+n));});
  });
  vite=await viteServer({configFile:false,plugins:[react()],resolve:{alias:{
    '@clerk/react':fileURLToPath(new URL('./additions.clerk.ts',import.meta.url))
  }},server:{host:'127.0.0.1',port:0,strictPort:true,proxy:{'/api':origin,'/vendor':origin,'/files':origin}}});
  await vite.listen();
  const addr=vite.httpServer!.address(); assert.ok(addr && typeof addr!=='string');
  const ui='http://127.0.0.1:'+addr.port;
  async function red(page:Page,base64:string) {
    return page.evaluate(async src=>{
      const img=new Image();img.src=src;await img.decode();
      const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
      const ctx=c.getContext('2d')!;ctx.drawImage(img,0,0);
      const p=ctx.getImageData(0,0,c.width,c.height).data;let n=0;
      for(let i=0;i<p.length;i+=4) if(p[i]!>190 && p[i+1]!<70 && p[i+2]!<70 && p[i+3]!>100)n++;
      return n;
    },base64);
  }
  for(const [kind] of fixtures) for(const width of [375,1280]) {
    const page=await browser.newPage({viewport:{width,height:800},ignoreHTTPSErrors:true});
    await page.addInitScript(()=>{window.addEventListener('message',e=>{if(e.data?.type==='proof-click') document.documentElement.dataset.clicked='yes';});});
    const slug='surface-'+kind;
    try {
      for(const [path,selector,owned] of [
        ['/piece/'+slug,'iframe.piece-frame',true],['/view/'+slug,'iframe.piece-frame',true],
        ['/view/'+slug+'?form=immersive','iframe.piece-frame',true],['/embed/'+slug,'iframe.piece-frame',false],
        ['/room?artist='+slug,'.room-scene iframe',false],['/artist/'+slug+'/wall','.artist-wall__surface iframe',false],
      ] as const) {
        await page.goto(ui+path);
        const frame=page.locator(selector).first();await frame.waitFor({state:'attached',timeout:15000});
        if(owned) await page.locator(path.includes('immersive') ? 'canvas[data-augmentrart-surface="page"]' : 'canvas.photo-drawing-canvas').waitFor();
        else await page.frameLocator(selector).locator('canvas[data-augmentrart-surface="layer"]').first().waitFor({state:'attached'});
        if ((kind==='p5' || kind==='c2') && path==='/piece/'+slug)
          await page.frameLocator(selector).locator('canvas:not([data-augmentrart-surface])').first().waitFor({timeout:20000});
        if (owned && !path.includes('immersive')) await page.waitForFunction(()=>{
          const c=document.querySelector<HTMLCanvasElement>('canvas.photo-drawing-canvas');
          return Boolean(c?.getContext('2d')?.getImageData(800,600,1,1).data[3]);
        });
        await page.waitForTimeout(700);
        const pixels=await red(page,'data:image/png;base64,'+(await page.screenshot()).toString('base64'));
        assert.ok(pixels>10,kind+' '+width+' '+path+' visible red pixels '+pixels);
        if(path==='/piece/'+slug || path==='/view/'+slug) {
          const point=await frame.evaluate(el=>{
            const r=el.getBoundingClientRect();
            for(let y=Math.max(1,r.top+2);y<Math.min(innerHeight,r.bottom);y+=15)
              for(let x=Math.max(1,r.left+2);x<Math.min(innerWidth,r.right);x+=15)
                if(document.elementFromPoint(x,y)===el) return {x,y};
            return null;
          });
          assert.ok(point,'frame has a clickable point');
          await page.mouse.click(point.x,point.y);
          await page.waitForFunction(()=>document.documentElement.dataset.clicked==='yes');
        }
      }
      const response=await page.request.get(origin+'/api/pieces/'+slug+'/render');
      assert.equal(response.status(),200);
      await page.goto(origin+'/api/pieces/'+slug+'/render');
      await page.locator('canvas[data-augmentrart-surface="layer"]').waitFor();
      assert.ok(await red(page,'data:image/png;base64,'+(await page.screenshot()).toString('base64'))>10);
      console.log(kind,width,'page view immersive embed room wall render passed');
    } finally {await page.close();}
  }
  // Capture the public frame, then store that image as the version thumbnail in the save transaction.
  const page=await browser.newPage({viewport:{width:1280,height:800},ignoreHTTPSErrors:true});
  await page.addInitScript('window.__name = function(value){return value}');
  await page.goto(ui+'/view/surface-html');
  await page.locator('iframe.piece-frame').waitFor();
  const baseCapture=await page.evaluate(()=>new Promise<string>((resolve,reject)=>{
    const f=document.querySelector('iframe.piece-frame') as HTMLIFrameElement;
    const timer=setTimeout(()=>reject(new Error('capture timeout')),15000);
    function receive(e:MessageEvent) {
      if(e.source!==f.contentWindow || e.data?.type!=='augmentrart:thumbnail' || e.data.request!=='proof')return;
      clearTimeout(timer);window.removeEventListener('message',receive);
      if(!e.data.image)reject(new Error(e.data.cause));else resolve(e.data.image);
    }
    window.addEventListener('message',receive);
    f.contentWindow!.postMessage({type:'augmentrart:capture',request:'proof',view:true},'*');
  }));
  const capture=await page.evaluate(async image=>{
    const modulePath='/src/web/components/surfaceCapture.ts';
    const {composeCodeSurface}=await import(modulePath);
    const frame=document.querySelector<HTMLIFrameElement>('iframe.piece-frame')!;
    const ink=document.querySelector<HTMLCanvasElement>('.photo-drawing-canvas')!;
    const wash=ink.parentElement!.querySelector<HTMLElement>('[data-photo-background]')!.dataset;
    const canvas=await composeCodeSurface(image,frame,ink,{colour:wash.photoBackground,opacity:Number(wash.photoOpacity)});
    return canvas.toDataURL('image/png') as string;
  },baseCapture);
  assert.ok(await red(page,capture)>10,'capture includes surface');
  const bytes=Buffer.from(capture.split(',')[1]!,'base64');
  const row=(await pool.query<{artist_id:number;current_version_id:number}>("SELECT artist_id,current_version_id FROM pieces WHERE slug='surface-html'")).rows[0]!;
  const id='abcdef0123456789abcdef0123456789',objectName='uploads/'+id+'.png';
  await writeFile(join(dir,objectName),bytes);
  const result=await store.save('surface-html',row.artist_id,1,record,Buffer.from(png,'base64'),
    {id,artistId:row.artist_id,objectName,role:'image',contentType:'image/png',sizeBytes:bytes.length,originalName:'Thumbnail'});
  assert.deepEqual(result,{revision:2,usedThumbnail:true});
  const thumb=await page.request.get(origin+'/files/'+id);
  assert.equal(thumb.status(),200);
  assert.ok(await red(page,'data:image/png;base64,'+(await thumb.body()).toString('base64'))>10,'stored thumbnail includes surface');
  await page.close(); console.log('stored thumbnail pixel check passed');
} finally {
  server?.kill(); await vite?.close(); await browser.close(); await pool.end();
}
