// Real app and API, with a fresh disposable database.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { chromium } from '@playwright/test';
import { Pool } from 'pg';
import { setupDatabase } from '../src/server/db/setup.js';
import { photoPiece } from '../src/core/photoPiece.js';
import { PostgresWorkspaceStore } from '../src/server/db/workspaceStore.js';

assert.ok(process.env.DATABASE_URL);
await setupDatabase();
const directory = await mkdtemp(join(tmpdir(), 'photo-embed-'));
const browser = await chromium.launch();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
let server: ReturnType<typeof spawn> | undefined;
try {
  const maker = await browser.newPage();
  const image = Buffer.from(await maker.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 800; c.height = 400;
    c.getContext('2d')!.fillRect(0, 0, 800, 400);
    return c.toDataURL().split(',')[1]!;
  }), 'base64');
  await maker.close();
  const artist = (await pool.query<{id:number}>("INSERT INTO artists (slug,name) VALUES ('embed-owner','Embed owner') RETURNING id")).rows[0]!.id;
  const file = 'd'.repeat(32), objectName = 'uploads/' + file + '.png';
  await mkdir(join(directory, 'uploads'), {recursive:true});
  await writeFile(join(directory, objectName), image);
  await pool.query("INSERT INTO files (id,artist_id,object_name,role,content_type,size_bytes,original_name,title,alt_text,confirmed_at) VALUES ($1,$2,$3,'image','image/png',$4,'photo.png','Photo','Photo',NOW())", [file,artist,objectName,image.length]);
  const {slug} = await new PostgresWorkspaceStore(pool).createDraft(artist, 'Embed photo', 'blank', photoPiece(file,'Photo'));
  await pool.query("UPDATE pieces SET status='active' WHERE slug=$1",[slug]);
  const port = await new Promise<number>(resolve => {
    const probe = createServer(); probe.listen(0,'127.0.0.1',() => {
      const addr = probe.address(); if (!addr || typeof addr === 'string') throw new Error('port');
      probe.close(() => resolve(addr.port));
    });
  });
  const base = 'http://127.0.0.1:' + port;
  server = spawn(process.execPath,['--import','tsx','src/server/index.ts'],{
    env:{...process.env,PORT:String(port),FILE_STORE_DIR:directory},stdio:['ignore','pipe','inherit']
  });
  await new Promise<void>((resolve,reject) => {
    const timer = setTimeout(() => reject(new Error('startup timeout')),15000);
    server!.stdout!.on('data', chunk => { if (String(chunk).includes('listening')) {clearTimeout(timer); resolve();} });
    server!.once('exit', code => {clearTimeout(timer); reject(new Error('server exit ' + code));});
  });
  for (const saved of [false,true]) {
    if (saved) {
      // The sizing check only needs a stored layer. PNG decoding uses a valid image.
      await pool.query('INSERT INTO photo_drawings (piece_id,photo_file_id,png,revision,artist_id) SELECT id,$1,$2,1,$3 FROM pieces WHERE slug=$4',[file,image,artist,slug]);
    }
    for (const width of [375,1280]) {
      const page = await browser.newPage({viewport:{width,height:800}});
      try {
        await page.goto(base + '/embed/' + slug);
        const frame = page.locator('.photo-drawing-frame .piece-frame-wrap');
        await frame.waitFor();
        const box = (await frame.boundingBox())!;
        const photo = page.frameLocator('iframe[title="Embed photo"]').getByRole('img',{name:'Photo'});
        await photo.waitFor();
        const size = await photo.evaluate((img: HTMLImageElement) => ({w:img.naturalWidth,h:img.naturalHeight,fit:getComputedStyle(img).objectFit}));
        assert.deepEqual(size,{w:800,h:400,fit:'contain'});
        assert.ok(box.height > 500, width + ' frame height ' + box.height);
        assert.equal(Math.round(box.width),width);
        console.log(width, saved ? 'saved' : 'empty', 'frame', Math.round(box.height), 'photo', size.w + 'x' + size.h);
      } finally { await page.close(); }
    }
  }
} finally { server?.kill(); await pool.end(); await browser.close(); }
