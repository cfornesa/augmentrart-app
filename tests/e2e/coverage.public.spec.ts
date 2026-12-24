import { expect, test } from '@playwright/test';
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { appendFileSync, mkdirSync } from 'node:fs';
import { buildPieceDocument } from '../../src/core/pieceDocument.js';
import { templates } from '../../src/core/templates/index.js';
import { cubeGlbBytes } from '../fixtures/uploadBytes.js';

test('capture produces real pixels for each piece kind', async ({ page }, info) => {
  test.setTimeout(180000);
  const three = await build({ stdin: { contents: "import * as THREE from 'three'; window.THREE=THREE", resolveDir: process.cwd() },
    bundle: true, format: 'iife', write: false });
  const model = await readFile(new URL('../../node_modules/@google/model-viewer/dist/model-viewer-umd.min.js', import.meta.url), 'utf8');
  await page.route('https://fixture.test/three.js', route => route.fulfill({ contentType: 'application/javascript', body: three.outputFiles[0]!.text }));
  await page.route('https://fixture.test/model.js', route => route.fulfill({ contentType: 'application/javascript', body: model }));
  const libraries = new Map<string, string>();
  for (const template of templates) {
    const url = template.htmlCode.match(/https:\/\/cdn\.jsdelivr\.net\/[^"]+/)?.[0];
    if (!url || template.id === 'threejs') continue;
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error('Could not fetch ' + template.id);
    libraries.set(url, await response.text());
  }
  await page.route('https://cdn.jsdelivr.net/**', route => {
    const body = libraries.get(route.request().url());
    return body ? route.fulfill({ contentType: 'application/javascript', body }) : route.abort();
  });
  await page.goto('/');
  const fixtures = [
    { id: 'styled HTML', htmlCode: '<main><b>Garden</b></main>', cssCode: 'body{background:#123456}main{background:#ff0000;width:300px;height:200px;color:white}', generatedCode: '' },
    { id: 'canvas 2D', htmlCode: '<canvas width="320" height="240"></canvas>', cssCode: '', generatedCode: "const c=document.querySelector('canvas').getContext('2d');c.fillStyle='red';c.fillRect(0,0,320,240);c.fillStyle='blue';c.fillRect(20,20,80,80)" },
    { id: 'asynchronous scene', htmlCode: '<canvas data-thumbnail-wait width="320" height="240"></canvas>', cssCode: '', generatedCode: "const c=document.querySelector('canvas').getContext('2d');c.fillStyle='red';c.fillRect(0,0,320,240);setTimeout(()=>{c.fillStyle='green';c.fillRect(0,0,320,240);dispatchEvent(new Event('augmentrart:thumbnail-ready'))},200)" },
    { id: 'image', htmlCode: '<img width="160" height="120" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aH0sAAAAASUVORK5CYII=">', cssCode: '', generatedCode: '' },
    ...templates.filter(t => t.id !== 'blank').map(t => ({
      ...t, htmlCode: t.id === 'threejs' ? t.htmlCode.replace(/https:[^"]+/, 'https://fixture.test/three.js') : t.htmlCode,
    })),
    { id: 'model-viewer', htmlCode: '<script src="https://fixture.test/model.js"></script><model-viewer style="width:640px;height:480px" src="data:model/gltf-binary;base64,' + cubeGlbBytes().toString('base64') + '"></model-viewer>', cssCode: '', generatedCode: '' },
    { id: 'broken', htmlCode: '', cssCode: '', generatedCode: "throw new Error('deliberate failure')" },
  ];
  for (const fixture of fixtures) {
    console.log('Capturing', fixture.id);
    const trace = info.project.name === 'phone' && fixture.id === 'aframe';
    if (trace) {
      mkdirSync('/private/tmp/s10-07-phone-verification', { recursive: true });
      const file = `/private/tmp/s10-07-phone-verification/trace-${process.pid}-run-${info.repeatEachIndex + 1}.log`;
      page.on('console', message => {
        if (message.text().startsWith('S10TRACE ')) appendFileSync(file, `${new Date().toISOString()} ${message.text()}\n`);
      });
      appendFileSync(file, `${new Date().toISOString()} start A-Frame phone proof\n`);
      console.log('A-Frame trace:', file);
    }
    let doc = buildPieceDocument({ title: fixture.id, thumbnailCapture: true, version: fixture });
    if (trace) doc = doc.replace('<head>', `<head><script>
      (function () {
        const start = performance.now(); let count = 0, ready = false, last = 0;
        function log(event) { console.log('S10TRACE ' + Math.round(performance.now() - start) + 'ms ' + event); }
        window.addEventListener('message', e => { if (e.data?.type === 'augmentrart:capture') log('capture message received'); });
        window.addEventListener('error', e => log('window error ' + e.message));
        document.addEventListener('loaded', e => { if (e.target.tagName === 'A-SCENE') log('loaded A-SCENE'); }, true);
        document.addEventListener('renderstart', e => { if (e.target.tagName === 'A-SCENE') log('renderstart A-SCENE'); }, true);
        const raf = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = callback => {
          if (!count) log('animation frame scheduled');
          return raf(time => {
          count++;
          const scene = document.querySelector('a-scene');
          if (!ready && scene && scene.hasLoaded) { ready = true; log('scene readiness seen at callback ' + count); }
          if (count === 1 || count % 60 === 0 || time - last >= 1000) {
            last = time; log('animation callbacks ' + count + ' sceneLoaded=' + Boolean(scene && scene.hasLoaded));
          }
          callback(time);
          });
        };
      })();
    </script>`);
    const result = await page.evaluate(async ({ doc, trace }) => {
      const frame = document.createElement('iframe');
      frame.setAttribute('sandbox', 'allow-scripts');
      frame.style.cssText = 'position:fixed;top:0;left:0;width:640px;height:480px;transform-origin:top left;z-index:2147483647;border:0';
      frame.style.transform = `scale(${Math.min(1, window.innerWidth / 640)})`;
      frame.srcdoc = doc;
      return await new Promise<{ image: boolean; colors: number; red: number }>((resolve, reject) => {
        const timer = setTimeout(() => { if (trace) console.log('S10TRACE parent timeout 20000ms'); cleanup(); reject(new Error('capture timed out')); }, 20000);
        function cleanup() { clearTimeout(timer); window.removeEventListener('message', receive); frame.remove(); }
        async function receive(event: MessageEvent) {
          if (event.source !== frame.contentWindow || event.data?.type !== 'augmentrart:thumbnail') return;
          if (trace) console.log('S10TRACE ' + (event.data.image ? 'PNG delivery' : 'null delivery: ' + event.data.cause));
          if (!event.data.image) { cleanup(); resolve({ image: false, colors: 0, red: 0 }); return; }
          try {
            const image = new Image(); image.src = event.data.image; await image.decode();
            const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
            const ctx = canvas.getContext('2d')!; ctx.drawImage(image, 0, 0);
            const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            const colors = new Set<string>(); let red = 0;
            for (let i = 0; i < pixels.length; i += 4) {
              if (!pixels[i + 3]) continue;
              colors.add(String(pixels.slice(i, i + 3)));
              if (pixels[i]! > 220 && pixels[i+1]! < 40 && pixels[i+2]! < 40) red++;
            }
            cleanup(); resolve({ image: true, colors: colors.size, red });
          } catch (error) { cleanup(); reject(error); }
        }
        window.addEventListener('message', receive);
        frame.onload = () => {
          if (trace) console.log('S10TRACE frame load');
          frame.contentWindow?.postMessage({ type: 'augmentrart:capture', request: 'test' }, '*');
          if (trace) console.log('S10TRACE capture request sent');
        };
        document.body.append(frame);
      });
    }, { doc, trace });
    console.log('Thumbnail fixture', fixture.id, result);
    if (fixture.id === 'broken') expect(result.image, fixture.id).toBe(false);
    else {
      expect(result.image, fixture.id).toBe(true);
      if (fixture.id === 'styled HTML') { expect(result.red).toBeGreaterThan(10000); expect(result.colors).toBeGreaterThan(2); }
      if (fixture.id === 'asynchronous scene') expect(result.red).toBe(0);
      if (['threejs', 'aframe', 'model-viewer'].includes(fixture.id)) expect(result.colors).toBeGreaterThan(2);
    }
  }
});

test('signed in editor saves an A-Frame thumbnail at phone size', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'Phone product path');
  test.skip(!process.env.VITE_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY || !process.env.E2E_CLERK_USER_EMAIL,
    'Clerk test credentials are required.');
  test.setTimeout(120000);
  const { clerk } = await import('@clerk/testing/playwright');
  const file = `/private/tmp/s10-07-phone-verification/product-${process.pid}.log`;
  mkdirSync('/private/tmp/s10-07-phone-verification', { recursive: true });
  appendFileSync(file, `${new Date().toISOString()} start product path\n`);
  page.on('console', message => {
    if (message.text().startsWith('S10TRACE ')) appendFileSync(file, `${new Date().toISOString()} ${message.text()}\n`);
  });
  const traceScript = `<script>
    (function () {
      const start=performance.now(); let count=0, ready=false;
      function log(s){console.log('S10TRACE '+Math.round(performance.now()-start)+'ms '+s)}
      window.addEventListener('message',e=>{if(e.data?.type==='augmentrart:capture')log('capture message received')});
      document.addEventListener('loaded',e=>{if(e.target.tagName==='A-SCENE')log('loaded A-SCENE')},true);
      document.addEventListener('renderstart',e=>{if(e.target.tagName==='A-SCENE')log('renderstart A-SCENE')},true);
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=cb=>{
        if(!count)log('animation frame scheduled');
        return raf(t=>{
          count++;
          if(!ready&&document.querySelector('a-scene')?.hasLoaded){ready=true;log('scene readiness seen at callback '+count)}
          if(count===1||count%60===0)log('animation callbacks '+count);
          cb(t);
        });
      };
    })();
  </script>`;
  await page.addInitScript(({ traceScript }) => {
    const descriptor = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'srcdoc')!;
    Object.defineProperty(HTMLIFrameElement.prototype, 'srcdoc', {
      ...descriptor,
      set(value: string) {
        if (value.includes('augmentrart:capture') && value.includes('<a-scene')) {
          console.log('S10TRACE product capture frame assigned');
          value = value.replace('<head>', '<head>' + traceScript)
            .replace("parent.postMessage({type:'augmentrart:thumbnail'", "console.log('S10TRACE '+(value?'PNG delivery':'null delivery')); parent.postMessage({type:'augmentrart:thumbnail'");
        }
        descriptor.set!.call(this, value);
      },
    });
  }, { traceScript });
  const fixture = templates.find(t => t.id === 'aframe')!;
  const url = fixture.htmlCode.match(/https:\/\/cdn\.jsdelivr\.net\/[^"]+/)![0];
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error('A-Frame library unavailable');
  const library = await response.text();
  await page.route(url, route => route.fulfill({ contentType: 'application/javascript', body: library }));
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const pending = page.waitForRequest(r => r.url().endsWith('/api/me') && Boolean(r.headers().authorization));
  await page.goto('/account');
  const headers = { Authorization: (await pending).headers().authorization! };
  const created = await page.request.post('/api/workspace/pieces', { headers, data: { title: 'A-Frame capture check ' + Date.now(), templateId: 'blank' } });
  expect(created.status()).toBe(201);
  const slug = (await created.json()).piece.slug as string;
  await page.goto('/workspace/piece/' + encodeURIComponent(slug));
  await page.getByLabel('HTML code').fill(fixture.htmlCode);
  await page.getByRole('tab', { name: 'JS' }).click();
  await page.getByLabel('JS code').fill(fixture.generatedCode);
  const upload = page.waitForResponse(r => r.url().includes('/api/thumbnails/') && r.request().method() === 'POST', { timeout: 25000 });
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  const started = Date.now();
  const saved = await upload;
  appendFileSync(file, `${new Date().toISOString()} upload response ${saved.status()} after ${Date.now()-started}ms\n`);
  expect(saved.status()).toBe(201);
  await expect(page.getByRole('img', { name: 'Current version thumbnail' })).toBeVisible();
  await page.request.delete('/api/workspace/pieces/' + encodeURIComponent(slug), { headers });
  console.log('Product trace:', file);
});

test('captured pictures appear on the universe, grid and artist page', async ({ page }) => {
  test.setTimeout(120000);
  const three = await build({ stdin: { contents: "import * as THREE from 'three'; window.THREE=THREE", resolveDir: process.cwd() },
    bundle: true, format: 'iife', write: false });
  await page.route('https://fixture.test/three.js', route => route.fulfill({ contentType: 'application/javascript', body: three.outputFiles[0]!.text }));
  await page.goto('/');
  const codes = [
    { htmlCode: '<main>Blue Garden</main>', cssCode: 'html{background:#102846}main{width:320px;height:220px;background:#198b84;color:white;font-size:52px}main::after{content:"";display:block;width:100px;height:80px;background:#ffab44}', generatedCode: '' },
    { htmlCode: '<canvas width="320" height="240"></canvas>', cssCode: '', generatedCode: "const c=document.querySelector('canvas').getContext('2d');c.fillStyle='#513687';c.fillRect(0,0,320,240);c.fillStyle='#ffcc55';c.fillRect(40,40,160,100)" },
    { ...templates.find(t => t.id === 'threejs')!, htmlCode: templates.find(t => t.id === 'threejs')!.htmlCode.replace(/https:[^"]+/, 'https://fixture.test/three.js') },
    { htmlCode: '', cssCode: '', generatedCode: "throw new Error('deliberately broken')" },
  ];
  const images: (string | null)[] = [];
  for (const code of codes) {
    const doc = buildPieceDocument({ title: 'Walk', thumbnailCapture: true, version: code });
    images.push(await page.evaluate(async doc => {
      const frame = document.createElement('iframe');
      frame.setAttribute('sandbox', 'allow-scripts');
      frame.style.cssText = 'position:fixed;top:0;left:0;width:640px;height:480px;transform-origin:top left;z-index:2147483647;border:0';
      frame.style.transform = `scale(${Math.min(1, window.innerWidth / 640)})`;
      frame.srcdoc = doc;
      return await new Promise<string | null>((resolve, reject) => {
        const timer = setTimeout(() => { cleanup(); reject(new Error('capture timed out')); }, 20000);
        function cleanup() { clearTimeout(timer); window.removeEventListener('message', receive); frame.remove(); }
        function receive(event: MessageEvent) {
          if (event.source !== frame.contentWindow || event.data?.type !== 'augmentrart:thumbnail') return;
          const image = event.data.image; cleanup(); resolve(image);
        }
        window.addEventListener('message', receive);
        frame.onload = () => frame.contentWindow?.postMessage({ type: 'augmentrart:capture', request: 'walk' }, '*');
        document.body.append(frame);
      });
    }, doc));
  }
  expect(images.map(Boolean)).toEqual([true, true, true, false]);
  for (const [index, image] of images.entries()) {
    if (image) await page.route('**/files/walk-' + index, route => route.fulfill({
      contentType: 'image/png', body: Buffer.from(image.split(',')[1]!, 'base64'),
    }));
  }
  const artist = { slug: 'walk-artist', name: 'Walk Artist', bio: '' };
  const pieces = ['Blue Garden', 'Canvas Study', 'Three Study', 'Broken Study'].map((title, index) => ({
    title, slug: 'walk-' + index, artist, description: '', updatedAt: '2026-01-01T00:00:00Z',
    thumbnailUrl: images[index] ? '/files/walk-' + index : null,
  }));
  await page.route('**/api/pieces?*', route => route.fulfill({ json: { pieces, total: pieces.length } }));
  await page.route('**/api/artists/walk-artist?*', route => route.fulfill({ json: { artist, pieces, hasMore: false } }));
  const width = page.viewportSize()!.width;
  const evidence = '/private/tmp/augmentrart-s10-07-walk';
  const { mkdir } = await import('node:fs/promises');
  await mkdir(evidence, { recursive: true });
  for (const [view, url] of [['universe', '/'], ['grid', '/?view=grid'], ['artist', '/artist/walk-artist']]) {
    await page.goto(url!);
    const cards = page.locator(view === 'universe' ? '.planet' : '.piece-card');
    await expect(cards).toHaveCount(4);
    for (let index = 0; index < 3; index++) {
      await expect.poll(() => cards.nth(index).locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    }
    await expect(cards.nth(3).locator('.thumbnail-tile--empty')).toHaveCount(1);
    for (const piece of pieces) await expect(page.getByText(piece.title, { exact: true })).toBeVisible();
    expect(await page.evaluate(() => ({ width: window.innerWidth, fits: document.documentElement.scrollWidth <= window.innerWidth }))).toEqual({ width, fits: true });
    await page.screenshot({ path: evidence + '/' + width + '-' + view + '.png', animations: 'disabled', scale: 'css' });
  }
});
