import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { chromium, type Page } from '@playwright/test';
import { emptySurface, type SurfaceRecord } from '../src/core/pieceSurface.js';

const server = await createServer({configFile:false,
  define:{'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY':JSON.stringify('fixture')},
  resolve:{alias:{'@clerk/react':fileURLToPath(new URL('./photoDrawingAuth.ts',import.meta.url))}},
  server:{host:'127.0.0.1',port:4219,strictPort:true},
  plugins: [react(), {name:'code-surface-fixture',configureServer(vite) {
    vite.middlewares.use((req,res,next)=>{
      if (req.url?.startsWith('/fixture')) {
        res.setHeader('Content-Type','text/html');
        res.end('<!doctype html><html><head><link rel="stylesheet" href="/src/web/styles.css"></head><body><script type="module">import RefreshRuntime from "/@react-refresh";RefreshRuntime.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>type=>type;window.__vite_plugin_react_preamble_installed__=true;</script><div id="root"></div><script type="module" src="/tests/codeSurface.mount.tsx"></script></body></html>');
      } else next();
    });
  }}]
});
await server.listen();
const browser=await chromium.launch();
async function pixel(page:Page, data:string, x:number,y:number) {
  return page.evaluate(async ({data,x,y})=>{
    const image=new Image(); image.src=data; await image.decode();
    const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
    const ctx=c.getContext('2d')!;ctx.drawImage(image,0,0);
    return Array.from(ctx.getImageData(Math.floor(x*c.width),Math.floor(y*c.height),1,1).data);
  },{data,x,y});
}
try {
  for (const width of [375,1280]) for (const input of ['mouse','touch'] as const) for (const kind of ['html','p5']) {
    if(process.env.PROOF_CASE && process.env.PROOF_CASE !== [width,input,kind].join('-')) continue;
    const context=await browser.newContext({viewport:{width,height:900},hasTouch:input==='touch',acceptDownloads:true});
    const page=await context.newPage();
    await page.addInitScript("window.__name = function(value){return value}");
    let record:SurfaceRecord=emptySurface(), png='', revision=0, stale=false, posts=0;
    await page.route('**/api/pieces/*/surface',async route=>{
      if(route.request().method()==='POST') {
        posts++;
        const body=route.request().postDataJSON() as {revision:number;record:SurfaceRecord;png:string;thumbnail:string};
        if(stale || body.revision!==revision) { await route.fulfill({status:409,json:{error:'stale'}}); return; }
        assert.ok(body.thumbnail); record=body.record;png=body.png;revision++;
        await route.fulfill({json:{revision}});
      } else await route.fulfill({json:{surface:revision?{record,png}:null,revision}});
    });
    const url='http://127.0.0.1:4219/fixture?kind='+kind+'&view='+(input==='touch'?'1':'0');
    await page.goto(url);
    const button=(name:string)=>page.getByRole('button',{name,exact:true});
    const canvas=page.locator('.photo-drawing-canvas');
    await button('Pencil').waitFor();
    let b=(await canvas.boundingBox())!;
    const cdp=input==='touch'?await context.newCDPSession(page):null;
    async function drag(x:number,y:number,dx:number,dy:number) {
      if(cdp) {
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx,y:y+dy}]});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      } else {await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:5});await page.mouse.up();}
    }
    if(kind==='html') {
      await page.evaluate(()=>window.addEventListener('message',e=>{if(e.data?.type==='piece-click')document.body.dataset.clicked='yes'}));
      await page.frameLocator('iframe.piece-frame').getByRole('button',{name:'Piece button'}).click();
      await page.waitForFunction(()=>document.body.dataset.clicked==='yes');
      await button('Editor').click();
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.frameLocator('iframe.piece-frame').getByRole('button',{name:'Piece button'}).click();
      await button('Editor').click();
    }
    await button('Line').click(); await canvas.scrollIntoViewIfNeeded(); b=(await canvas.boundingBox())!; await drag(b.x+b.width*.3,b.y+b.height*.4,b.width*.25,0);
    await button('Cursor').click(); await canvas.scrollIntoViewIfNeeded(); b=(await canvas.boundingBox())!; await drag(b.x+b.width*.4,b.y+b.height*.4,0,b.height*.1);
    await button('Layers').click();
    await button('New folder').click();
    await page.getByRole('checkbox',{name:'Select Line 1'}).check();
    await button('Rename Line 1').click();
    await page.getByRole('textbox',{name:'Layer name'}).fill('Stroke');
    await page.getByRole('textbox',{name:'Layer name'}).press('Enter');
    await button('Undo').click(); await button('Redo').click();
    await button('Background colour').click();
    await page.getByRole('slider',{name:'Background opacity'}).fill('40');
    await button('Close colour picker').click();
    await button('Save drawing').click();
    await page.getByText('Drawing saved.').waitFor();
    assert.equal(revision,1); assert.equal(record.background.opacity,40); assert.equal(record.marks[0]?.name,'Stroke');
    await page.reload(); await button('Pencil').waitFor();
    await page.waitForFunction(()=>Boolean(document.querySelector<HTMLCanvasElement>('.photo-drawing-canvas')?.getContext('2d')?.getImageData(0,0,1600,1200).data.some(v=>v)));
    stale=true; await button('Save drawing').click();
    await page.getByText('Someone saved a newer drawing. Reload to see it.').waitFor(); assert.equal(revision,1);
    if(kind==='html') {
      const raw=await page.evaluate(()=>new Promise<{image:string|null;cause?:string}>(resolve=>{
        const f=document.querySelector<HTMLIFrameElement>('iframe.piece-frame')!;
        function receive(e:MessageEvent){if(e.source===f.contentWindow && e.data?.type==='augmentrart:thumbnail' && e.data.request==='diagnostic'){window.removeEventListener('message',receive);resolve(e.data)}}
        window.addEventListener('message',receive);f.contentWindow!.postMessage({type:'augmentrart:capture',request:'diagnostic',view:true},'*');
      }));
      assert.ok(raw.image, 'capture cause '+raw.cause);
      const downloadPromise=page.waitForEvent('download');
      await button('Take screenshot').click();
      const download=await downloadPromise;
      const path=await download.path(); assert.ok(path);
      const bytes=await (await import('node:fs/promises')).readFile(path);
      const screenshot='data:image/png;base64,'+bytes.toString('base64');
      const frameBox=(await page.locator('iframe.piece-frame').boundingBox())!;
      const inkBox=(await canvas.boundingBox())!;
      const left=(inkBox.x-frameBox.x)/frameBox.width, top=(inkBox.y-frameBox.y)/frameBox.height;
      const sx=inkBox.width/frameBox.width, sy=inkBox.height/frameBox.height;
      const wash=await pixel(page,screenshot,left+sx*.8,top+sy*.8);
      assert.ok(Math.abs(wash[0]!-121)<12 && Math.abs(wash[1]!-143)<12 && Math.abs(wash[2]!-163)<12, 'wash pixels '+wash);
      const dark=await page.evaluate(async ({src,left,top,sx,sy})=>{
        const image=new Image();image.src=src;await image.decode();
        const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
        const ctx=c.getContext('2d')!;ctx.drawImage(image,0,0);
        const data=ctx.getImageData(Math.floor(c.width*(left+sx*.3)),Math.floor(c.height*(top+sy*.35)),Math.floor(c.width*sx*.3),Math.floor(c.height*sy*.25)).data;
        let n=0;for(let i=0;i<data.length;i+=4)if(data[i]!<110 && data[i+1]!<110 && data[i+2]!<110 && data[i+3]===255)n++;
        return n;
      },{src:screenshot,left,top,sx,sy});
      assert.ok(dark>0, 'screenshot includes ink '+JSON.stringify(record.marks));
      const image=await page.evaluate(async()=>{
        const f=document.querySelector<HTMLIFrameElement>('iframe.piece-frame')!;
        return new Promise<string>((resolve,reject)=>{
          const timer=setTimeout(()=>reject(new Error('capture timeout')),15000);
          function receive(e:MessageEvent){if(e.source===f.contentWindow && e.data?.type==='augmentrart:thumbnail' && e.data.request==='pixel'){clearTimeout(timer);window.removeEventListener('message',receive);resolve(e.data.image)}}
          window.addEventListener('message',receive);f.contentWindow!.postMessage({type:'augmentrart:capture',request:'pixel',view:true},'*');
        });
      });
      assert.ok((await pixel(page,image,.8,.8))[3]!>0);
    }
    const visitor=await context.newPage();
    await visitor.route('**/api/pieces/*/surface',route=>route.fulfill({json:{surface:{record,png},revision}}));
    await visitor.goto(url+'&role=visitor');
    await visitor.getByRole('button',{name:'Pencil',exact:true}).waitFor();
    await visitor.getByRole('button',{name:'Pencil',exact:true}).click();
    await visitor.locator('.photo-drawing-canvas').scrollIntoViewIfNeeded();
    const v=(await visitor.locator('.photo-drawing-canvas').boundingBox())!;
    await visitor.mouse.click(v.x+v.width*.8,v.y+v.height*.8);
    await visitor.getByRole('button',{name:'Save drawing',exact:true}).click();
    await visitor.getByText('Your changes are local to this browser.').waitFor();
    assert.ok(await visitor.evaluate(key=>JSON.parse(localStorage.getItem(key) ?? '{}').marks?.length>1,'augmentrart:surface:visitor:'+kind));
    await visitor.reload(); await visitor.getByText('Your changes are local to this browser.').waitFor();
    let downloaded=false;
    await visitor.route('**/api/download/visitor/*',async route=>{
      const body=route.request().postDataJSON() as {drawing?:string;background?:{opacity:number}};
      assert.ok(body.drawing); assert.equal(body.background?.opacity,40); downloaded=true;
      await route.fulfill({contentType:'application/zip',body:Buffer.from('zip fixture')});
    });
    await visitor.getByRole('button',{name:'Download piece',exact:true}).click();
    await visitor.waitForFunction(()=>!Array.from(document.querySelectorAll('button')).some(b=>b.textContent?.includes('Downloading')));
    assert.ok(downloaded);
    assert.equal(posts,2); assert.equal(revision,1);
    await context.close(); console.log(kind,width,input,'save, reload, stale, layers and local passed');
  }
} finally {await browser.close();await server.close();}
