import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { insert, threeSession } from '../src/core/threeSession.js';
const host=(await build({stdin:{contents:"import './src/web/features/additions/host.ts'",resolveDir:process.cwd()},bundle:true,format:'iife',write:false})).outputFiles[0]!.text;
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==','base64');
const file={id:'a'.repeat(32),role:'image',title:'Piece image',name:'Piece image',access:'',state:'ready'};
const own={...file,id:'b'.repeat(32),title:'Own image',access:'fixture-token'};
const artistRecord=insert(threeSession(),'cube',[0,0,0]).record;
let writes=0;
const server=await createServer({configFile:false,plugins:[react(),{name:'visitor-fixture',configureServer(vite){
  vite.middlewares.use((req,res,next)=>{
    const path=new URL(req.url??'/', 'http://localhost').pathname;
    if(path==='/fixture'){
      res.setHeader('Content-Type','text/html');
      res.end('<html><head><script type="module">import R from "/@react-refresh";R.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>t=>t;window.__vite_plugin_react_preamble_installed__=true;</script><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/visitorEditing.mount.tsx"></script></body></html>');
    } else if(path==='/vendor/additions-host.js'){res.setHeader('Content-Type','text/javascript');res.end(host);}
    else if(path.startsWith('/files/')){res.setHeader('Content-Type','image/png');res.setHeader('Access-Control-Allow-Origin','*');res.end(png);}
    else if(path==='/api/pieces/fixture/additions/files'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({files:[file]}));}
    else if(path==='/api/uploads'){assert.equal(req.headers.authorization,'Bearer visitor');res.setHeader('Content-Type','application/json');res.end(JSON.stringify({files:[own],total:1}));}
    else if(path==='/api/pieces/fixture/additions'){
      if(req.method==='POST') writes++;
      res.setHeader('Content-Type','application/json');res.end(JSON.stringify({record:artistRecord,revision:0,hasThumbnail:false}));
    } else next();
  });
}}],server:{host:'127.0.0.1',port:0}});
await server.listen();
const address=server.httpServer!.address();assert.ok(address && typeof address!=='string');
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try {
  for(const width of [375,1280]) for(const signed of [false,true]){
    const context=await browser.newContext({viewport:{width,height:900}});
    const page=await context.newPage();
    const base:string='http://127.0.0.1:'+address.port+'/fixture';
    const button=(name:string)=>page.getByRole('button',{name,exact:true});
    await page.goto(base+(signed?'?signed':''));
    const before:string=await (await page.request.get(base.replace('/fixture','/api/pieces/fixture/additions'))).text();
    await button('3D editor').click();
    await button('Insert sphere').click();
    await button('Insert asset').click();
    await button('Insert Piece image').click();
    await button('Close assets').waitFor({state:'hidden'});
    await button('Insert asset').click();
    if(signed) { await button('Insert Own image').click(); await button('Close assets').waitFor({state:'hidden'}); }
    else {
      assert.equal(await button('Insert Own image').count(),0);
      assert.equal(await page.locator('input[type=file]').count(),0);
      await button('Close assets').click();
    }
    await button('Save').click();
    await page.getByText('Saved in this browser.').waitFor();
    const local=await page.evaluate(()=>localStorage.getItem('augmentrart:three:visitor:fixture'));
    assert.ok(local);
    const record=JSON.parse(local);
    assert.deepEqual(record.objects.map((o:{kind:string})=>o.kind),signed?['cube','sphere','image','image']:['cube','sphere','image']);
    const after:string=await (await page.request.get(base.replace('/fixture','/api/pieces/fixture/additions'))).text();
    assert.equal(after,before);
    await page.reload();
    await button('3D editor').click();
    assert.equal(await page.getByRole('checkbox').count(),signed?4:3);
    await button('Toggle permission').click();
    await page.getByText('Your local changes are read-only while visitor editing is off.').waitFor();
    assert.equal(await button('3D editor').count(),0);
    assert.equal(await button('Editor').count(),0);
    await page.locator('iframe').contentFrame().locator('canvas[data-augmentrart-additions="layer"]').waitFor();
    assert.equal(await page.evaluate(()=>localStorage.getItem('augmentrart:three:visitor:fixture')),local);
    await page.goto(base+'?off');
    await page.getByText('Your local changes are read-only while visitor editing is off.').waitFor();
    await context.close();
    const clean=await browser.newContext({viewport:{width,height:900}});
    const empty=await clean.newPage();await empty.goto(base+'?off');
    assert.equal(await empty.getByRole('button',{name:'Editor',exact:true}).count(),0);
    assert.equal(await empty.getByRole('button',{name:'3D editor',exact:true}).count(),0);
    await empty.getByRole('button',{name:'Toggle artist'}).click();
    await empty.getByRole('button',{name:'3D editor',exact:true}).click();
    await clean.close();
  }
  assert.equal(writes,0);
} finally {await browser.close();await server.close();}
