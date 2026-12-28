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
import { photoPiece } from '../src/core/photoPiece.js';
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
    code.code.htmlCode = code.code.htmlCode.replace('data-drawing="off"', 'data-drawing="anyone"');
    const { slug } = await new PostgresWorkspaceStore(pool).createDraft(artist, 'Screenshot photo ' + i, 'blank', code);
    await pool.query("UPDATE pieces SET status='active' WHERE slug=$1", [slug]);
    slugs.push(slug);
  }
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
    const page = await browser.newPage({ viewport: { width, height: 900 }, acceptDownloads: true });
    page.setDefaultTimeout(3000);
    async function check(name: string, run: () => Promise<void>) {
      try { await run(); console.log(width, name, 'passed'); }
      catch (error) { failures.push(width + ' ' + name + ': ' + String(error)); }
    }
    await page.goto(base + '/piece/' + slugs[0]);
    const canvas = page.locator('.photo-drawing-canvas');
    await canvas.waitFor();
    await check('surface controls', async () => {
      for (const name of ['Pencil','Paint','Eraser','Line','Rectangle','Circle','Colour']) {
        const button = page.getByRole('button', { name, exact: true });
        assert.equal(await button.count(), 1, name);
        assert.equal(await button.evaluate(el => Boolean(el.closest('.photo-drawing-frame'))), true, name);
        assert.equal((await button.innerText()).trim(), '');
      }
      assert.equal(await page.getByRole('button', { name: 'Clear drawing' }).count(), 0);
    });
    await check('tools and colour', async () => {
      await page.getByRole('button', { name: 'Colour', exact: true }).click({ timeout: 2000 });
      await page.getByRole('textbox', { name: 'Hex colour' }).fill('#12ab67', { timeout: 2000 });
      await page.getByRole('textbox', { name: 'Hex colour' }).press('Tab');
      await page.getByRole('button', { name: 'Close colour picker' }).click();
      const box = (await canvas.boundingBox())!;
      const x = box.x + box.width * .35, y = box.y + box.height * .4;
      async function drag() {
        await page.mouse.move(x, y); await page.mouse.down();
        await page.mouse.move(x + box.width * .12, y + box.height * .08, { steps: 5 }); await page.mouse.up();
      }
      for (const name of ['Pencil','Paint','Line','Rectangle','Circle']) {
        await page.getByRole('button', { name, exact: true }).click({ timeout: 2000 }); await drag();
        const count = await canvas.evaluate(el => {
          const c = el as HTMLCanvasElement, data = c.getContext('2d')!.getImageData(0,0,c.width,c.height).data;
          let n=0; for(let i=0;i<data.length;i+=4) if(data[i+3] && Math.abs(data[i]!-18)<3 && Math.abs(data[i+1]!-171)<3) n++;
          return n;
        });
        assert.ok(count > 0, name);
      }
      assert.equal(await page.getByRole('button', { name: 'Clear drawing' }).count(), 1);
      await page.getByRole('button', { name: 'Eraser' }).click(); await drag();
      await page.getByRole('button', { name: 'Clear drawing' }).click();
      assert.equal(await page.getByRole('button', { name: 'Clear drawing' }).count(), 0);
    });
    await check('fullscreen surface', async () => {
      await page.getByRole('button', { name: 'Expand view' }).click();
      await page.waitForFunction(() => document.fullscreenElement?.classList.contains('photo-drawing-frame'), undefined, { timeout: 3000 });
      await page.getByRole('button', { name: 'Exit fullscreen' }).click();
    });
    await check('unsaved screenshot', async () => {
      await page.getByRole('button', { name: 'Colour', exact: true }).click();
      await page.getByRole('textbox', { name: 'Hex colour' }).fill('#ff0000');
      await page.getByRole('textbox', { name: 'Hex colour' }).press('Tab');
      await page.getByRole('button', { name: 'Close colour picker' }).click();
      await page.getByRole('button', { name: 'Pencil' }).click();
      const b = (await canvas.boundingBox())!;
      const f = (await page.locator('.piece-frame').boundingBox())!;
      await page.mouse.move(b.x+b.width*.45,b.y+b.height*.4); await page.mouse.down();
      await page.mouse.move(b.x+b.width*.55,b.y+b.height*.4,{steps:15}); await page.mouse.up();
      const download = page.waitForEvent('download', { timeout: 5000 });
      await page.getByRole('button', { name: 'Take screenshot' }).click();
      const stream = await (await download).createReadStream(), chunks: Buffer[] = [];
      for await (const chunk of stream) chunks.push(Buffer.from(chunk));
      const data = 'data:image/png;base64,' + Buffer.concat(chunks).toString('base64');
      const result = await page.evaluate(async ({ data, x, y, bx, by }) => {
        const im = await createImageBitmap(await (await fetch(data)).blob());
        const c=document.createElement('canvas'); c.width=im.width;c.height=im.height;
        const ctx=c.getContext('2d')!;ctx.drawImage(im,0,0);
        const area = ctx.getImageData(Math.round(c.width*x)-4,Math.round(c.height*y)-4,9,9).data;
        let red = false;
        for (let i=0;i<area.length;i+=4) if (area[i]! > 240 && area[i+1]! < 20 && area[i+2]! < 20) red = true;
        return { red, background:Array.from(ctx.getImageData(Math.round(c.width*bx),Math.round(c.height*by),1,1).data) };
      }, { data, x: (b.x+b.width*.5-f.x)/f.width, y: (b.y+b.height*.4-f.y)/f.height,
        bx: (b.x+b.width*.2-f.x)/f.width, by: (b.y+b.height*.3-f.y)/f.height });
      assert.ok(result.red);
      assert.deepEqual(result.background,[36,104,172,255]);
    });
    await check('view and embed', async () => {
      await page.goto(base + '/view/' + slugs[0]);
      await page.locator('.photo-drawing-canvas').waitFor();
      assert.equal(await page.getByRole('button', { name: 'Pencil' }).evaluate(el => Boolean(el.closest('.photo-drawing-frame'))),true);
      await page.getByRole('button', { name: 'Fullscreen', exact: true }).click();
      await page.waitForFunction(() => document.fullscreenElement?.classList.contains('photo-drawing-frame'));
      await page.locator('.photo-drawing-frame').getByRole('button', { name: 'Exit fullscreen', exact: true }).click();
      await page.goto(base + '/embed/' + slugs[0]);
      await page.locator('.photo-drawing-canvas').waitFor();
      assert.equal(await page.getByRole('button', { name: 'Pencil' }).count(),0);
    });
    await page.close();
  }
  const savedPage = await browser.newPage();
  const saved = await savedPage.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 800; c.height = 625;
    const ctx = c.getContext('2d')!; ctx.fillStyle = '#ff0000'; ctx.fillRect(390, 300, 20, 25);
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await savedPage.close();
  await pool.query('INSERT INTO photo_drawings (piece_id,photo_file_id,png,revision,artist_id) SELECT id,$1,$2,1,$3 FROM pieces WHERE slug=$4',
    ['d'.repeat(32), Buffer.from(saved, 'base64'), artist, slugs[0]]);
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(base + '/embed/' + slugs[0]);
    await page.waitForFunction(() => {
      const c = document.querySelector<HTMLCanvasElement>('.photo-drawing-canvas');
      return Boolean(c && c.getContext('2d')?.getImageData(400, 312, 1, 1).data[0] === 255);
    });
    assert.equal(await page.getByRole('button', { name: 'Pencil' }).count(), 0);
    console.log(width, 'saved embed drawing without tools passed');
    await page.close();
  }
  assert.deepEqual(failures, []);
} finally {
  server?.kill(); await browser.close(); await pool.end();
}
