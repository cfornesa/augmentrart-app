import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import type { AdditionRecord } from '../src/core/pieceAdditions.js';
const bundle = async (contents:string,globalName?:string) => (await build({stdin:{contents,resolveDir:process.cwd()},bundle:true,format:'iife',write:false,...(globalName?{globalName}:{})})).outputFiles[0]!.text;
const host=await bundle("import './src/web/features/additions/host.ts'");
const three=await bundle('export * from "three"','THREE');
let record: AdditionRecord | null=null, revision=0;
const server=await createServer({configFile:false,plugins:[react(),{name:'three-fixture',configureServer(vite) {
  vite.middlewares.use((req,res,next)=>{
    if (req.url?.startsWith('/fixture?')) {res.setHeader('Content-Type','text/html');res.end('<html><head><script type="module">import R from "/@react-refresh";R.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>t=>t;window.__vite_plugin_react_preamble_installed__=true;</script><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/threeEditor.mount.tsx"></script></body></html>');}
    else if (req.url==='/vendor/additions-host.js' || req.url==='/fixture-three.js') {res.setHeader('Content-Type','application/javascript');res.end(req.url.startsWith('/vendor')?host:three);}
    else if (req.url==='/api/pieces/fixture/additions') {
      res.setHeader('Content-Type','application/json');
      if(req.method==='POST') {let body='';req.on('data',c=>body+=c);req.on('end',()=>{const data=JSON.parse(body);assert.equal(data.revision,revision);record=data.record;res.end(JSON.stringify({revision:++revision}));});}
      else res.end(JSON.stringify({record,revision,hasThumbnail:false}));
    } else next();
  });
}}],server:{host:'127.0.0.1',port:0}});
await server.listen();
const address=server.httpServer!.address(); assert.ok(address && typeof address!=='string');
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try {
  for (const width of [375,1280]) for (const scene of ['global','platform']) {
    record=null; revision=0;
    const context=await browser.newContext({viewport:{width,height:900},hasTouch:width===375});
    const page=await context.newPage();
    await page.goto('http://127.0.0.1:'+address.port+'/fixture?scene='+scene);
    const button=(name:string)=>page.getByRole('button',{name,exact:true});
    await button('3D editor').click();
    await page.locator('iframe').contentFrame().locator('canvas[data-augmentrart-additions], canvas').first().waitFor();
    for (const kind of ['sphere','cube','box']) {
      await button('Insert '+kind).click();
      await page.getByLabel('Name',{exact:true}).waitFor();
    }
    const bounds=(await page.locator('iframe').boundingBox())!;
    const x=bounds.x+bounds.width/2, y=bounds.y+bounds.height/2;
    if (width===375) await page.touchscreen.tap(x,y); else await page.mouse.click(x,y);
    assert.equal(await page.getByRole('checkbox', {checked:true}).count(),1);
    await button('Marquee').click();
    await page.waitForTimeout(200);
    if (width===375) {
      const cdp=await context.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+65,y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-65,y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await cdp.detach();
    } else {
      await page.mouse.move(x+65,y); await page.mouse.down();
      await page.mouse.move(x-65,y,{steps:5}); await page.mouse.up();
    }
    await page.waitForFunction(() => document.querySelectorAll('.three-row input[type=checkbox]:checked').length === 3);
    await button('Marquee').click();
    await page.waitForTimeout(200);
    const before=await page.getByRole('group',{name:'Selection'}).locator('input[type=number]').first().inputValue();
    if (width===375) {
      const cdp=await context.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+20,y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await cdp.detach();
    } else {
      await page.mouse.move(x,y); await page.mouse.down(); await page.mouse.move(x+20,y,{steps:4}); await page.mouse.up();
    }
    await page.waitForFunction(v => (document.querySelector('.three-panel fieldset input[type=number]') as HTMLInputElement)?.value !== v,before);
    await button('Right').click();
    await page.keyboard.press('PageUp');
    await page.getByLabel('position').count().catch(()=>0);
    const pos=page.getByRole('group',{name:'Selection'});
    const numbers=pos.locator('input[type=number]');
    await numbers.nth(0).fill('1'); await numbers.nth(3).fill('2'); await numbers.nth(8).fill('45');
    await pos.locator('input[type=color]').fill('#ff0000');
    await button('Undo').click(); await button('Redo').click();
    await button('Copy').click(); await button('Paste').click(); await button('Delete').click();
    await button('Save').click(); await page.getByText('Saved.',{exact:true}).waitFor();
    assert.equal((record as AdditionRecord | null)?.objects.length,3);
    assert.equal((record as AdditionRecord | null)?.objects[2]?.colour,'#ff0000');
    assert.equal((record as AdditionRecord | null)?.objects[2]?.rotation[2],45);
    const saved=JSON.stringify(record);
    await page.reload(); await button('3D editor').click();
    await page.getByRole('checkbox').first().waitFor();
    assert.equal(await page.getByRole('checkbox').count(),3);
    assert.equal(JSON.stringify(record),saved);
    await button('Editor').click(); assert.equal(await button('3D editor').count(),0);
    await button('Controls').click(); assert.equal(await page.getByText('Moving view',{exact:true}).count(),0);
    await context.close();
    console.log(width,scene,'insert, fields, history, save, reload and toggles passed');
  }
} finally { await browser.close(); await server.close(); }
