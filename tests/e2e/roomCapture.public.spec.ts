import { expect, test } from '@playwright/test';
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';

test.use({ channel: 'chrome' });

test('room capture includes live pieces and labels without controls at viewport widths', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Run the three widths once.');
  test.setTimeout(180_000);
  const three = (await build({ stdin: { contents: "import * as THREE from 'three'; window.THREE=THREE", resolveDir: process.cwd() },
    bundle: true, format: 'iife', write: false })).outputFiles[0]!.text;
  const fixtures = [
    { title: 'Canvas', htmlCode: '<canvas width="320" height="200"></canvas>', generatedCode: "const c=document.querySelector('canvas').getContext('2d');function tick(){c.fillStyle='#ff0000';c.fillRect(0,0,320,200);requestAnimationFrame(tick)}tick()" },
    { title: 'Three', htmlCode: '<script>' + three.replaceAll('</script', '<\\/script') + '</script><canvas></canvas>', generatedCode: "const r=new THREE.WebGLRenderer({canvas:document.querySelector('canvas')});r.setSize(320,200);const s=new THREE.Scene(),c=new THREE.PerspectiveCamera(60,1.6,.1,100);c.position.z=3;s.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial({color:0x00ff00})));function tick(){r.render(s,c);requestAnimationFrame(tick)}tick()" },
    { title: 'DOM', htmlCode: '<main style="position:absolute;inset:0;background:#ff00ff;color:white">DOM garden</main>', generatedCode: '' },
  ].map((piece, index) => ({ ...piece, slug: 'capture-' + index, description: '', artist: { slug: 'artist', name: 'Artist' },
    updatedAt: '2026-12-20', thumbnailUrl: null, cssCode: '' }));
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    const piece = fixtures.find(p => path === '/api/pieces/' + p.slug);
    return route.fulfill({ json: piece ? { piece: { ...piece, version: piece } } :
      path === '/api/pieces' ? { pieces: fixtures, total: fixtures.length } : { look: {} } });
  });
  for (const width of [375, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/room');
    const scene = page.locator('.room-scene');
    await expect(scene.locator('iframe').first()).toBeAttached();
    for (const fixture of fixtures) {
      const label = scene.getByRole('button', { name: 'Open ' + fixture.title });
      await expect(label).toHaveCSS('font-size', '18px');
      await expect(label).toHaveCSS('color', 'rgb(255, 255, 255)');
      await label.evaluate(el => (el as HTMLElement).focus({ preventScroll: true }));
      await expect(label).toBeFocused();
      const labelBox = await label.boundingBox();
      expect(labelBox!.height).toBeGreaterThanOrEqual(44);
      expect(labelBox!.width).toBeGreaterThanOrEqual(44);
      await label.dispatchEvent('click');
      const dialog = page.getByRole('dialog', { name: 'Artwork full view' });
      if (await dialog.count()) await dialog.getByRole('button', { name: 'Close' }).click();
      await expect.poll(async () => {
        const a = await label.boundingBox(), b = await scene.boundingBox();
        return Boolean(a && b && a.x+a.width/2 > b.x && a.x+a.width/2 < b.x+b.width);
      }, { timeout: 12000 }).toBe(true);
      const slot = scene.locator('.room-slot').filter({ has: page.getByRole('button', { name: 'Open ' + fixture.title }) });
      await expect(slot.locator('iframe')).toBeAttached({ timeout: 12000 });
      await expect(slot.frameLocator('iframe').locator(fixture.title === 'DOM' ? 'main' : 'canvas')).toBeVisible();
      await page.waitForTimeout(300);
      const download = page.waitForEvent('download');
      await scene.getByRole('button', { name: 'Take screenshot' }).click();
      const file = await download;
      expect(file.suggestedFilename()).toBe('room-view.png');
      const bytes = await readFile((await file.path())!);
      const counts = await page.evaluate(async base64 => {
        const img = new Image(); img.src = 'data:image/png;base64,' + base64; await img.decode();
        const canvas = document.createElement('canvas'); canvas.width = img.width; canvas.height = img.height;
        const ctx = canvas.getContext('2d')!; ctx.drawImage(img, 0, 0);
        const p = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        const counts = [0, 0, 0];
        for (let i = 0; i < p.length; i += 4) {
          const r = p[i]!, g = p[i+1]!, b = p[i+2]!;
          if (r > 245 && g < 10 && b < 10) counts[0]!++;
          if (g > 245 && r < 10 && b < 10) counts[1]!++;
          if (r > 245 && b > 245 && g < 10) counts[2]!++;
        }
        return counts;
      }, bytes.toString('base64'));
      expect(counts[fixtures.indexOf(fixture)], width + ' ' + fixture.title + ' ' + JSON.stringify(counts)).toBeGreaterThan(100);
      if (fixture.title === 'DOM') expect(counts[2]).toBeGreaterThan(20000);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const buttons = scene.locator('.room-control-menus button:visible');
    for (const button of await buttons.all()) {
      await button.focus();
      await expect(button).toBeFocused();
      const box = await button.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
    }
  }
});

test('scene pixels follow the room and image view', async ({ page }, info) => {
  test.setTimeout(180_000);
  test.skip(info.project.name !== 'desktop', 'Widths are exercised explicitly.');
  const art = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" fill="#ff0000"/></svg>').toString('base64');
  const piece = { slug: 'proof', title: 'Proof artwork', description: '', updatedAt: '2026-12-20',
    thumbnailUrl: art, artist: { slug: 'artist', name: 'Artist' }, htmlCode: '<main style="position:absolute;inset:0;background:#ff0000"></main>', cssCode: '', generatedCode: '' };
  const pieces = Array.from({ length: 9 }, (_, i) => ({ ...piece, slug: i === 4 ? 'proof' : 'proof-' + i, title: 'Proof artwork ' + i }));
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 480;
      const ctx = canvas.getContext('2d')!;
      const paint = () => { ctx.fillStyle = '#00ff00'; ctx.fillRect(0,0,640,480); };
      paint(); const stream = canvas.captureStream(15);
      const timer = window.setInterval(() => {
        if (stream.getTracks().every(t => t.readyState === 'ended')) clearInterval(timer); else paint();
      }, 60);
      return stream;
    };
  });
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    const found = pieces.find(p => path === '/api/pieces/' + p.slug);
    return route.fulfill({ json: found ? { piece: { ...found, version: found } } :
      path === '/api/pieces' ? { pieces, total: pieces.length } : { look: {} } });
  });
  async function compare(live: Buffer, saved: Buffer, controls: { x: number; y: number }[], wall: { x: number; y: number } | null = null) {
    return page.evaluate(async ({ live, saved, controls, wall }) => {
      async function read(data: string) {
        const image = new Image(); image.src = 'data:image/png;base64,' + data; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d')!; ctx.drawImage(image,0,0);
        return { width: canvas.width, height: canvas.height, data: ctx.getImageData(0,0,canvas.width,canvas.height).data };
      }
      const a = await read(live), b = await read(saved);
      const pixel = (p: typeof a, x: number, y: number) => [...p.data.slice((y*p.width+x)*4,(y*p.width+x)*4+4)];
      const sample = (x: number,y: number) => ({ x,y, live: pixel(a,x,y), saved: pixel(b,x,y) });
      const find = (kind: string) => {
        for (let y=5;y<b.height-5;y+=1) for (let x=5;x<b.width-5;x+=1) {
          const [r,g,blue] = pixel(a,x,y);
          if ((kind === 'feed' || kind === 'ceiling' || kind === 'floor') &&
            [[-3,0],[3,0],[0,-3],[0,3]].some(([dx,dy]) => {
              const q = pixel(a,x+dx!,y+dy!);
              return Math.abs(q[0]!-r!) + Math.abs(q[1]!-g!) + Math.abs(q[2]!-blue!) > 10;
            })) continue;
          if ((kind === 'feed' && g! > 220 && r! < 40 && blue! < 40) ||
            (kind === 'art' && r! > 220 && g! < 40 && blue! < 40) ||
            (kind === 'ceiling' && r === 64 && g === 58 && blue === 77) ||
            (kind === 'floor' && r === 86 && g === 73 && blue === 84) ||
            (kind === 'title' && r! > 190 && g! > 190 && blue! > 190 && Math.max(r!,g!,blue!)-Math.min(r!,g!,blue!) < 15))
            return sample(x,y);
        }
        return null;
      };
      const artPoints: {x: number; y: number}[] = [];
      for (let y=5;y<b.height-5;y+=5) for (let x=5;x<b.width-5;x+=5) {
        const [r,g,blue] = pixel(a,x,y);
        if (r! > 220 && g! < 40 && blue! < 40) artPoints.push({x,y});
      }
      const artSamples = artPoints.length ? [
        ...[[0,0],[1,0],[1,1],[0,1],[.5,.5]].map(([fx,fy]) => {
          const xs=artPoints.map(p=>p.x), ys=artPoints.map(p=>p.y);
          const tx=Math.min(...xs)+(Math.max(...xs)-Math.min(...xs))*fx!;
          const ty=Math.min(...ys)+(Math.max(...ys)-Math.min(...ys))*fy!;
          const nearest=artPoints.reduce((best,p) => (p.x-tx)**2+(p.y-ty)**2 < (best.x-tx)**2+(best.y-ty)**2 ? p : best);
          return sample(nearest.x,nearest.y);
        })
      ] : [];
      return { width: b.width, height: b.height, feed: find('feed'), ceiling: find('ceiling'),
        floor: find('floor'), wall: wall ? sample(wall.x,wall.y) : null, title: find('title'), art: artSamples,
        controls: controls.map(p => sample(p.x,p.y)) };
    }, { live: live.toString('base64'), saved: saved.toString('base64'), controls, wall });
  }
  async function download() {
    const pending = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Take screenshot' }).click();
    const file = await pending;
    return readFile((await file.path())!);
  }
  for (const width of [375,1280]) for (const heading of [0,90,135,180,270,315]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/room');
    const scene = page.locator('.room-scene');
    await expect(scene).toBeVisible();
    await expect(scene.locator('iframe').first()).toBeAttached();
    await page.locator('button[title="Camera controls"]').click();
    await page.getByRole('button', { name: 'Start camera' }).click();
    await expect.poll(() => page.locator('video').evaluate(v => (v as HTMLVideoElement).readyState)).toBeGreaterThanOrEqual(2);
    await page.getByRole('button', { name: 'Close Camera' }).click();
    const box = (await scene.boundingBox())!;
    let distance = heading / .18;
    while (distance > .01) {
      const start = await scene.evaluate(el => {
        const r = el.getBoundingClientRect();
        for (const f of [.25,.35,.45,.55,.65,.75]) {
          const x = r.left+20, y = r.top+r.height*f, hit = document.elementFromPoint(x,y);
          if (hit && el.contains(hit) && !hit.closest('button,a,input,select,aside')) return {x,y};
        }
        throw new Error('No drag start');
      });
      const amount = Math.min(distance, box.width-40);
      await page.mouse.move(start.x,start.y); await page.mouse.down();
      await page.mouse.move(start.x+amount,start.y); await page.mouse.up();
      distance -= amount;
    }
    const actualHeading = await scene.locator('.room-world').evaluate(el => {
      const m = new DOMMatrix(getComputedStyle(el).transform);
      return (Math.atan2(m.m31, m.m11) * 180 / Math.PI + 360) % 360;
    });
    expect(Math.abs(((actualHeading-heading+540)%360)-180)).toBeLessThan(1);
    const controls = heading === 0 ? await scene.evaluate(el => {
      if (!el.querySelector('.hand-status-pill')) {
        const pill = document.createElement('div'); pill.className = 'hand-status-pill'; pill.textContent = 'HAND STEERING READY';
        pill.dataset.proof = 'pill'; el.append(pill);
      }
      const r = el.getBoundingClientRect();
      return [...el.querySelectorAll('.scheme-movement button, .hand-status-pill')].map(node => {
        const b = node.getBoundingClientRect();
        return { x: Math.round(b.left+b.width/2-r.left), y: Math.round(b.top+b.height/2-r.top) };
      }).filter(p => p.x >= 0 && p.y >= 0 && p.x < r.width && p.y < r.height);
    }) : [];
    const hidden = await page.addStyleTag({ content: '.room-scene > :not(.room-world):not(.room-camera-wall) { visibility: hidden !important; } .room-end { pointer-events: auto !important; }' });
    const wall = await scene.evaluate(el => {
      const r = el.getBoundingClientRect();
      for (let y=10;y<r.height-10;y+=10) for (let x=10;x<r.width-10;x+=10) {
        if (document.elementFromPoint(r.left+x,r.top+y)?.classList.contains('room-end')) return { x,y };
      }
      return null;
    });
    const live = await scene.screenshot();
    await hidden.evaluate(el => el.parentNode?.removeChild(el));
    const result = await compare(live, await download(), controls, wall);
    await page.locator('[data-proof="pill"]').evaluateAll(nodes => nodes.forEach(n => n.remove()));
    console.log('room pixels', width, heading, JSON.stringify(result));
    expect(result.ceiling).not.toBeNull();
    if (result.feed) expect(result.feed.saved[1]).toBeGreaterThan(210);
    if (result.title) expect(result.title.saved[0]).toBeGreaterThan(150);
    for (const p of result.controls) expect(p.saved.slice(0,3)).not.toEqual([48,48,52]);
    for (const p of result.art) { expect(p.saved[0]).toBeGreaterThan(150); expect(p.saved[1]).toBeLessThan(110); }
    expect(result.width).toBe(Math.round(box.width)); expect(result.height).toBe(Math.round(box.height));
    if (heading === 0) { expect(result.art.length).toBeGreaterThan(0); expect(result.title).not.toBeNull(); }

  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/room');
  const room = page.locator('.room-scene');
  await expect(room).toBeVisible();
  const roomBox = (await room.boundingBox())!;
  const hideRoom = await page.addStyleTag({ content: '.room-scene > :not(.room-world):not(.room-camera-wall) { visibility: hidden !important; }' });
  const offLive = await room.screenshot();
  await hideRoom.evaluate(el => el.parentNode?.removeChild(el));
  const off = await compare(offLive, await download(), [{ x: Math.round(roomBox.width*.35), y: Math.round(roomBox.height*.3) }]);
  console.log('camera off pixels', JSON.stringify(off));
  expect(off.feed).toBeNull();
  expect(off.controls[0]!.saved[1]).toBeLessThan(180);
  await page.goto('/room/image/proof');
  await expect(page.locator('.image-room__art img')).toBeVisible();
  const imageScene = page.locator('.image-room__scene');
  const hidden = await page.addStyleTag({ content: '.image-room__scene > :not(.image-room__walls) { visibility: hidden !important; }' });
  const live = await imageScene.screenshot();
  await hidden.evaluate(el => el.parentNode?.removeChild(el));
  const image = await compare(live, await download(), []);
  console.log('image pixels', JSON.stringify(image));
  expect(image.art.length).toBeGreaterThan(0);
  for (const p of image.art) expect(p.saved[0]).toBeGreaterThan(150);
});
