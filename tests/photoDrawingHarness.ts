// Start the real app with disposable photo fixtures for photoDrawing.browser.ts.
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { Pool } from 'pg';
import { setupDatabase } from '../src/server/db/setup.js';
import { writeSetting } from '../src/core/pieceRegistry.js';
import { photoPiece } from '../src/core/photoPiece.js';
import { PostgresWorkspaceStore } from '../src/server/db/workspaceStore.js';

if (!process.env.DATABASE_URL) throw new Error('A fresh database is required');
await setupDatabase();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const directory = await mkdtemp(join(tmpdir(), 'photo-drawing-'));
const browser = await chromium.launch();
let server: ReturnType<typeof spawn> | undefined;
try {
  const page = await browser.newPage();
  const image = Buffer.from(await page.evaluate(() => {
    const canvas = document.createElement('canvas'); canvas.width = 800; canvas.height = 625;
    return canvas.toDataURL().split(',')[1]!;
  }), 'base64');
  await page.close();
  const artist = (await pool.query<{id:number}>("INSERT INTO artists (slug,name) VALUES ('drawing-browser-owner','Drawing owner') RETURNING id")).rows[0]!.id;
  const file = 'd'.repeat(32), objectName = 'uploads/' + file + '.png';
  await mkdir(join(directory, 'uploads'), { recursive: true });
  await writeFile(join(directory, objectName), image);
  await pool.query("INSERT INTO files (id,artist_id,object_name,role,content_type,size_bytes,original_name,title,alt_text,confirmed_at) VALUES ($1,$2,$3,'image','image/png',$4,'photo.png','Photo','Photo',NOW())", [file, artist, objectName, image.length]);
  for (const setting of ['anyone', 'off']) {
    const code = photoPiece(file, 'Photo');
    code.code.htmlCode = code.code.htmlCode.replace('data-drawing="anyone"', 'data-drawing="' + setting + '"');
    if (setting === 'anyone') code.code.htmlCode = writeSetting(code.code.htmlCode, 'on', 'visitor-editing');
    const { slug } = await new PostgresWorkspaceStore(pool).createDraft(artist, 'drawing-' + setting, 'blank', code);
    await pool.query("UPDATE pieces SET slug=$1,status='active' WHERE slug=$2", ['drawing-' + setting, slug]);
  }
  const port = process.env.E2E_PORT || '38127';
  server = spawn(process.execPath, ['--import', 'tsx', 'src/server/index.ts'], {
    env: { ...process.env, PORT: port, FILE_STORE_DIR: directory }, stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Server startup timed out')), 15000);
    server!.stdout!.on('data', chunk => { if (String(chunk).includes('listening')) { clearTimeout(timer); resolve(); } });
    server!.once('exit', code => { clearTimeout(timer); reject(new Error('Server exited ' + code)); });
  });
  const test = spawn(process.execPath, ['--import', 'tsx', 'tests/photoDrawing.browser.ts'], {
    env: { ...process.env, DRAWING_TEST_URL: 'http://127.0.0.1:' + port }, stdio: 'inherit',
  });
  const result = await new Promise<number>(resolve => test.once('exit', code => resolve(code ?? 1)));
  if (result) process.exitCode = result;
} finally { server?.kill(); await browser.close(); await pool.end(); }
