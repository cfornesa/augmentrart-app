// Real app and API. Run with DATABASE_URL for a fresh disposable database.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { Pool } from 'pg';
import { setupDatabase } from '../src/server/db/setup.js';
import { writeSetting } from '../src/core/pieceRegistry.js';
import { photoPiece } from '../src/core/photoPiece.js';
import { PostgresPhotoDrawingStore } from '../src/server/db/photoDrawingStore.js';
import { PostgresWorkspaceStore } from '../src/server/db/workspaceStore.js';

assert.ok(process.env.DATABASE_URL);
await setupDatabase();
const directory = await mkdtemp(join(tmpdir(), 'photo-screenshot-'));
const browser = await chromium.launch();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
let server: ReturnType<typeof spawn> | undefined;
try {
  const maker = await browser.newPage();
  const photos = await maker.evaluate(() => {
    const c = document.createElement('canvas'), ctx = c.getContext('2d')!;
    c.width = 4000; c.height = 3125;
    const p = ctx.createImageData(c.width, c.height);
    let seed = 123;
    for (let i = 0; i < p.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      p.data[i] = seed >>> 24; p.data[i + 1] = seed >>> 16; p.data[i + 2] = seed >>> 8; p.data[i + 3] = 255;
    }
    ctx.putImageData(p, 0, 0);
    const large = c.toDataURL('image/jpeg', .6).split(',')[1]!;
    c.width = 800; c.height = 625;
    ctx.fillStyle = '#2468ac'; ctx.fillRect(0, 0, c.width, c.height);
    return [ctx.canvas.toDataURL().split(',')[1]!, large];
  });
  await maker.close();
  const artist = (await pool.query<{ id: number }>("INSERT INTO artists (slug,name) VALUES ('screenshot-test-owner','Screenshot owner') RETURNING id")).rows[0]!.id;
  const slugs: string[] = [];
  for (let i = 0; i < photos.length; i++) {
    const id = (i ? 'e' : 'd').repeat(32), objectName = 'uploads/' + id + (i ? '.jpg' : '.png');
    const bytes = Buffer.from(photos[i]!, 'base64');
    const { mkdir } = await import('node:fs/promises');
    await mkdir(join(directory, 'uploads'), { recursive: true });
    await writeFile(join(directory, objectName), bytes);
    await pool.query("INSERT INTO files (id,artist_id,object_name,role,content_type,size_bytes,original_name,title,alt_text,confirmed_at) VALUES ($1,$2,$3,'image',$5,$4,'photo',$6,'Photo',NOW())", [id, artist, objectName, bytes.length, i ? 'image/jpeg' : 'image/png', 'Photo']);
    const code = photoPiece(id, 'Photo');
    code.code.htmlCode = writeSetting(code.code.htmlCode, 'on', 'visitor-editing');
    const { slug } = await new PostgresWorkspaceStore(pool).createDraft(artist, 'Screenshot photo ' + i, 'blank', code);
    await pool.query("UPDATE pieces SET status='active' WHERE slug=$1", [slug]);
    slugs.push(slug);
  }
  const store = new PostgresPhotoDrawingStore(pool);
  assert.equal(await store.save(slugs[0]!, artist, 0, {
    png: Buffer.from(photos[0]!, 'base64'), base: 'none', marks: [], baseErase: [], baseHidden: false,
    background: { colour: '#ff0000', opacity: 40 },
  }, 'd'.repeat(32)), 'saved');
  const port = await new Promise<number>(resolve => {
    const probe = createServer();
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      if (!address || typeof address === 'string') throw new Error('No port');
      probe.close(() => resolve(address.port));
    });
  });
  const base = 'http://127.0.0.1:' + port;
  server = spawn(process.execPath, ['--import', 'tsx', 'src/server/index.ts'], {
    env: { ...process.env, PORT: String(port), FILE_STORE_DIR: directory }, stdio: ['ignore', 'pipe', 'inherit']
  });
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Server startup timed out')), 15000);
    server!.stdout!.on('data', chunk => { if (String(chunk).includes('listening')) { clearTimeout(timer); resolve(); } });
    server!.once('exit', code => { clearTimeout(timer); reject(new Error('Server exited ' + code)); });
  });
  const failures: string[] = [];
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 1400 }, acceptDownloads: true });
    try {
    const response = await page.goto(base + '/piece/' + slugs[0]);
    if (!response || response.status() !== 200) {
      const body = response ? await response.text() : '';
      throw new Error(width + ' photoScreenshot piece navigation expected 200, received ' +
        (response?.status() ?? 'no response') + ', body: ' + body);
    }
      {
      await page.waitForFunction(() => document.querySelector<HTMLElement>('[data-photo-opacity]')?.dataset.photoOpacity === '40');
      const frameColour = await page.locator('.piece-frame').evaluate(el => getComputedStyle(el).backgroundColor);
      const rgb = frameColour.match(/\d+/g)!.map(Number);
      const expected = [255, 0, 0].map((v, i) => Math.round(v * .4 + rgb[i]! * .6));
      const ink = (await page.locator('.photo-drawing-canvas').boundingBox())!;
      const frame = (await page.locator('.piece-frame').boundingBox())!;
      const ix = (ink.x - frame.x) / frame.width, iy = (ink.y - frame.y) / frame.height;
      const right = ix + ink.width / frame.width, bottom = iy + ink.height / frame.height;
      const gap = iy > .005 ? [.5, iy / 2] : bottom < .995 ? [.5, (1 + bottom) / 2] :
        ix > .005 ? [ix / 2, .5] : right < .995 ? [(1 + right) / 2, .5] : null;
      assert.ok(gap, 'fixture must have a surround');
      const shot = await page.screenshot();
      const preview = await page.evaluate(async ({ data, x, y }) => {
        const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob());
        const c = document.createElement('canvas'); c.width = image.width; c.height = image.height;
        const ctx = c.getContext('2d')!; ctx.drawImage(image, 0, 0);
        return Array.from(ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data);
      }, { data: shot.toString('base64'), x: frame.x + frame.width * gap[0]!, y: frame.y + frame.height * gap[1]! });
      const pending = page.waitForEvent('download', { timeout: 20000 });
      await page.getByRole('button', { name: 'Take screenshot' }).click();
      const download = await pending, stream = await download.createReadStream(), parts: Buffer[] = [];
      for await (const part of stream) parts.push(Buffer.from(part));
      const screenshot = await page.evaluate(async ({ data, gap }) => {
        const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob());
        const c = document.createElement('canvas'); c.width = image.width; c.height = image.height;
        const ctx = c.getContext('2d')!; ctx.drawImage(image, 0, 0);
        return Array.from(ctx.getImageData(Math.floor(c.width * gap[0]!), Math.floor(c.height * gap[1]!), 1, 1).data);
      }, { data: Buffer.concat(parts).toString('base64'), gap });
      console.log(width, frameColour, 'preview', preview, 'screenshot', screenshot);
      assert.ok([...expected, 255].every((v,i) => Math.abs(preview[i]! - v) <= 3));
      assert.ok([255,0,0,102].every((v,i) => Math.abs(screenshot[i]! - v) <= 8));
      }
      const canvas = page.locator('.photo-drawing-canvas');
      await canvas.waitFor();
      await page.getByRole('button', { name: 'Pencil' }).click();
      await page.getByRole('button', { name: 'Colour', exact: true }).click();
      await page.getByRole('textbox', { name: 'Hex colour' }).fill('#ff0000');
      await page.getByRole('textbox', { name: 'Hex colour' }).press('Tab');
      await page.getByRole('button', { name: 'Close colour picker' }).click();
      await canvas.scrollIntoViewIfNeeded();
      const box = (await canvas.boundingBox())!;
      const frame = (await page.locator('.piece-frame').boundingBox())!;
      await page.mouse.move(box.x + box.width * .4, box.y + box.height * .48);
      await page.mouse.down();
      for (let row = 0; row <= 20; row++) {
        await page.mouse.move(box.x + box.width * (row % 2 ? .4 : .6), box.y + box.height * (.48 + row * .002));
      }
      await page.mouse.up();
      const downloadPromise = page.waitForEvent('download', { timeout: 20000 });
      await page.getByRole('button', { name: 'Take screenshot' }).click();
      const download = await downloadPromise;
      const stream = await download.createReadStream();
      const chunks: Buffer[] = [];
      for await (const chunk of stream) chunks.push(Buffer.from(chunk));
      const data = 'data:image/png;base64,' + Buffer.concat(chunks).toString('base64');
      const x = (box.x + box.width * .5 - frame.x) / frame.width;
      const y = (box.y + box.height * .5 - frame.y) / frame.height;
      const bx = (box.x + box.width * .2 - frame.x) / frame.width;
      const by = (box.y + box.height * .4 - frame.y) / frame.height;
      const pixels = await page.evaluate(`(async () => {
        const image = await createImageBitmap(await (await fetch(${JSON.stringify(data)})).blob());
        const c = document.createElement('canvas'); c.width = image.width; c.height = image.height;
        const ctx = c.getContext('2d'); ctx.drawImage(image, 0, 0);
        return [[${x}, ${y}], [${bx}, ${by}]].map(([x,y]) => Array.from(ctx.getImageData(Math.round(c.width*x), Math.round(c.height*y), 1, 1).data));
      })()`) as number[][];
      // Resampling may blend the edge of a pencil stroke by a few colour values.
      assert.ok(pixels[0]![0]! >= 250 && pixels[0]![1]! <= 5 && pixels[0]![2]! <= 5 && pixels[0]![3] === 255, JSON.stringify(pixels[0]));
      assert.deepEqual(pixels[1], [36, 104, 172, 255]);
      console.log(width, 'stroke and photo passed');
      await page.getByRole('button', { name: 'Background colour' }).click();
      const hex = page.getByRole('textbox', { name: 'Hex colour' });
      await hex.fill('#336699'); await hex.press('Tab');
      const opacity = page.getByRole('slider', { name: 'Background opacity' });
      for (const strength of [40, 0]) {
        await opacity.fill(String(strength));
        await page.getByRole('button', { name: 'Close colour picker' }).click();
        const pending = page.waitForEvent('download', { timeout: 20000 });
        await page.getByRole('button', { name: 'Take screenshot' }).click();
        const dl = await pending, input = await dl.createReadStream(), parts: Buffer[] = [];
        for await (const part of input) parts.push(Buffer.from(part));
        const url = 'data:image/png;base64,' + Buffer.concat(parts).toString('base64');
        const ix = (box.x - frame.x) / frame.width, iy = (box.y - frame.y) / frame.height;
        const right = ix + box.width / frame.width, bottom = iy + box.height / frame.height;
        const gap = iy > .005 ? [.5, iy / 2] : bottom < .995 ? [.5, (1 + bottom) / 2] :
          ix > .005 ? [ix / 2, .5] : right < .995 ? [(1 + right) / 2, .5] : null;
        assert.ok(gap, 'fixture must have a photo surround');
        const pixel = await page.evaluate(`(async () => {
          const image = await createImageBitmap(await (await fetch(${JSON.stringify(url)})).blob());
          const c = document.createElement('canvas'); c.width = image.width; c.height = image.height;
          const ctx = c.getContext('2d'); ctx.drawImage(image,0,0);
          return Array.from(ctx.getImageData(Math.floor(c.width * ${gap[0]}), Math.floor(c.height * ${gap[1]}),1,1).data);
        })()`) as number[];
        if (strength === 0) assert.equal(pixel[3], 0);
        else {
          assert.ok(Math.abs(pixel[3]! - 102) <= 1, JSON.stringify(pixel));
          for (let i = 0; i < 3; i++) assert.ok(Math.abs(pixel[i]! - [51,102,153][i]!) <= 2, JSON.stringify(pixel));
        }
        await page.getByRole('button', { name: 'Background colour' }).click();
      }
      await page.getByRole('button', { name: 'Close colour picker' }).click();
      console.log(width, 'background opacity 40 and 0 pixels passed');
    } catch (error) { failures.push(width + ' stroke: ' + String(error)); }
    await page.addInitScript(`window.addEventListener('message', e => { if(e.data?.type === 'augmentrart:thumbnail') window.lastCaptureLength = e.data.image?.length; })`);
    const viewResponse = await page.goto(base + '/view/' + slugs[1]);
    if (!viewResponse || viewResponse.status() !== 200) {
      throw new Error(width + ' photoScreenshot view navigation expected 200, received ' +
        (viewResponse?.status() ?? 'no response') + ', body: ' + (viewResponse ? await viewResponse.text() : ''));
    }
    try {
      await page.locator('.photo-drawing-canvas').waitFor();
      const downloadPromise = page.waitForEvent('download', { timeout: 20000 });
      await page.getByRole('button', { name: 'Take screenshot' }).click();
      await downloadPromise;
      const length = await page.evaluate('window.lastCaptureLength') as number;
      assert.ok(length > 0, 'large capture must return PNG data');
      console.log(width, 'large download passed', length);
    } catch (error) { failures.push(width + ' large: ' + String(error)); }
    await page.close();
  }
  assert.deepEqual(failures, []);
} finally {
  server?.kill();
  await browser.close();
  await pool.end();
}
