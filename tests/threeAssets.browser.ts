// Browser proof for library and confirmed uploads, including a real Draco mesh.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { deflateSync } from 'node:zlib';
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { dracoModel } from './fixtures/dracoModel.js';
import type { AdditionRecord } from '../src/core/pieceAdditions.js';

function png(): Buffer {
  const crc=(data:Buffer)=>{let c=0xffffffff;for(const b of data){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
  const chunk=(type:string,data:Buffer)=>{const name=Buffer.from(type),len=Buffer.alloc(4),sum=Buffer.alloc(4);len.writeUInt32BE(data.length);sum.writeUInt32BE(crc(Buffer.concat([name,data])));return Buffer.concat([len,name,data,sum]);};
  const header=Buffer.alloc(13);header.writeUInt32BE(2,0);header.writeUInt32BE(1,4);header[8]=8;header[9]=6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(Buffer.from([0,255,0,0,255,0,255,0,255]))),chunk('IEND',Buffer.alloc(0))]);
}
const require=createRequire(import.meta.url);
const host=(await build({stdin:{contents:"import './src/web/features/additions/host.ts'",resolveDir:process.cwd()},bundle:true,format:'iife',write:false})).outputFiles[0]!.text;
const model=dracoModel(), image=png();
type FileEntry={id:string;name:string;title:string|null;role:'image'|'model';access:string;state:'ready'|'draft';bytes:Buffer};
let files:FileEntry[]=[], record:AdditionRecord|null=null, revision=0;
const server=await createServer({configFile:false,plugins:[react(),{name:'asset-fixture',configureServer(vite) {
  vite.middlewares.use((req,res,next)=>{
    const url=new URL(req.url??'/', 'http://fixture');
    const json=(value:unknown)=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value));};
    const body=async()=>{const chunks:Buffer[]=[];for await(const c of req)chunks.push(c as Buffer);return Buffer.concat(chunks);};
    if(url.pathname==='/fixture') {
      res.setHeader('Content-Type','text/html');res.end('<html><head><script type="module">import R from "/@react-refresh";R.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>t=>t;window.__vite_plugin_react_preamble_installed__=true;</script><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/threeEditor.mount.tsx"></script></body></html>');return;
    }
    if(url.pathname==='/vendor/additions-host.js') {res.setHeader('Content-Type','text/javascript');res.end(host);return;}
    if(url.pathname.startsWith('/vendor/three-decoders/')) {
      const [, , ,group,file]=url.pathname.split('/');
      if(!group||!file||!['draco','basis'].includes(group)||!['draco_wasm_wrapper.js','draco_decoder.wasm','draco_decoder.js','basis_transcoder.js','basis_transcoder.wasm'].includes(file)){res.statusCode=404;res.end();return;}
      res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Content-Type',file.endsWith('wasm')?'application/wasm':'text/javascript');
      void readFile(require.resolve('three/examples/jsm/libs/'+group+'/'+file)).then(b=>res.end(b));return;
    }
    if(url.pathname.startsWith('/files/')) {
      const f=files.find(f=>f.id===url.pathname.slice(7));if(!f){res.statusCode=404;res.end();return;}
      res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Content-Type',f.role==='image'?'image/png':'model/gltf+json');res.end(f.bytes);return;
    }
    if(url.pathname==='/api/uploads' && req.method==='POST') {
      void body().then(bytes=>{
        const role=url.searchParams.get('role') as 'image'|'model', id=(files.length+1).toString(16).padStart(32,'0');
        files.push({id,role,name:url.searchParams.get('name')??role,title:null,access:'fixture',state:'draft',bytes});json({file:{id}});
      });return;
    }
    if(/^\/api\/uploads\/[a-f0-9]+\/details$/.test(url.pathname)) {
      void body().then(b=>{const f=files.find(f=>f.id===url.pathname.split('/')[3])!;f.title=JSON.parse(b.toString()).title;f.state='ready';json({file:f});});return;
    }
    if(url.pathname==='/api/uploads') {
      const ids=url.searchParams.get('ids')?.split(',');
      const matched=files.filter(f=>ids?ids.includes(f.id):f.state==='ready');
      json({files:matched.map(({bytes:_bytes,...f})=>f),total:matched.length});return;
    }
    if(url.pathname==='/api/pieces/fixture/additions') {
      if(req.method==='POST') {void body().then(b=>{const data=JSON.parse(b.toString());assert.equal(data.revision,revision);record=data.record;json({revision:++revision});});}
      else json({record,revision,hasThumbnail:false});
      return;
    }
    next();
  });
}}],server:{host:'127.0.0.1',port:0}});
await server.listen();
const address=server.httpServer!.address();assert.ok(address && typeof address!=='string');
const rendered=`el => new Promise((resolve,reject)=>{
      let tries=0;
      const check=()=>{
        const copy=document.createElement('canvas');copy.width=el.width;copy.height=el.height;
        const ctx=copy.getContext('2d');ctx.drawImage(el,0,0);
        const data=ctx.getImageData(0,0,copy.width,copy.height).data;
        if(data.some((v,i)=>i%4===3 && v>0)){resolve();return;}
        if(++tries>120){reject(new Error('No rendered assets'));return;}requestAnimationFrame(check);
      };requestAnimationFrame(check);
    })`;
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try {
  for(const width of [375,1280]) {
    files=[{id:'a'.repeat(32),role:'model',name:'Draco',title:'Draco',access:'fixture',state:'ready',bytes:model},
      {id:'b'.repeat(32),role:'image',name:'Picture',title:'Picture',access:'fixture',state:'ready',bytes:image}];
    record=null;revision=0;
    const context=await browser.newContext({viewport:{width,height:900},hasTouch:width===375});
    const outside:string[]=[], decoders:string[]=[];
    context.on('request',r=>{const u=r.url();if(/^https?:/.test(u) && !u.startsWith('http://127.0.0.1:'+address.port+'/')) outside.push(u);
      if(u.includes('/vendor/three-decoders/')) decoders.push(u);});
    const page=await context.newPage();
    await page.goto('http://127.0.0.1:'+address.port+'/fixture?scene=platform');
    const button=(name:string)=>page.getByRole('button',{name,exact:true});
    await button('3D editor').click();
    for(const name of ['Draco','Picture']) {
      await button('Insert asset').click();await button('Insert '+name).click();
      await page.waitForFunction(n=>(document.querySelector('.three-panel fieldset input') as HTMLInputElement)?.value===n,name);
      if (name==='Draco') {
        const canvas=page.locator('iframe').contentFrame().locator('canvas[data-augmentrart-additions="layer"]');
        await canvas.evaluate(rendered);
        assert.ok(decoders.some(u=>u.endsWith('.wasm')),'Draco WASM must load before inserting the image');
      }
      await page.getByLabel('Name',{exact:true}).fill(name+' edited');await page.getByLabel('Name',{exact:true}).press('Tab');
    }
    for(const kind of ['model','image'] as const) {
      await button('Insert asset').click();
      await page.getByLabel('File kind').selectOption(kind);
      await page.getByLabel('Asset file').setInputFiles({name:kind==='model'?'upload.gltf':'upload.png',
        mimeType:kind==='model'?'model/gltf+json':'image/png',buffer:kind==='model'?model:image});
      await button('Upload asset').click();
      await page.getByLabel('Title',{exact:true}).fill('Uploaded '+kind);
      await page.getByLabel('Alt text').fill('An uploaded '+kind);
      await button('Confirm and insert').click();
      await page.waitForFunction(n=>(document.querySelector('.three-panel fieldset input') as HTMLInputElement)?.value===n,'Uploaded '+kind);
    }
    await page.getByLabel('Opacity',{exact:true}).fill('55');
    await button('Copy').click();await button('Paste').click();await button('Undo').click();await button('Redo').click();await button('Undo').click();
    await button('Save').click();await page.getByText('Saved.',{exact:true}).waitFor();
    assert.equal(record!.objects.length,4);
    assert.deepEqual(record!.objects.map(o=>o.kind),['model','image','model','image']);
    assert.equal(record!.objects[1]!.size[0],2);
    assert.equal(record!.objects[3]!.opacity,55);
    await page.reload();await button('3D editor').click();
    await page.getByRole('checkbox',{name:'Uploaded image'}).waitFor();
    const frame=page.locator('iframe').contentFrame();
    await frame.locator('canvas[data-augmentrart-additions="layer"]').waitFor();
    const canvas=frame.locator('canvas[data-augmentrart-additions="layer"]');
    await canvas.evaluate(rendered);
    await page.waitForTimeout(500);
    assert.ok(decoders.some(u=>u.endsWith('.wasm')),'Draco WASM must be fetched locally');
    assert.deepEqual(outside,[]);
    await context.close();
    console.log('Asset browser proof passed at '+width+' px');
  }
} finally {await browser.close();await server.close();}
