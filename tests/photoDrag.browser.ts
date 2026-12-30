// Diagnosis only. Run once per condition and case with a fresh DATABASE_URL.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';
import { Pool } from 'pg';
import { setupDatabase } from '../src/server/db/setup.js';
import { seedDrawingFixture } from './photoDrawingFixture.js';
import { PostgresPhotoDrawingStore, type DrawingSave } from '../src/server/db/photoDrawingStore.js';

const name = process.env.DRAG_CASE;
const width = Number(process.env.DRAG_WIDTH);
const condition = process.env.DRAG_CONDITION;
assert.ok(name && ['A', 'D'].includes(name) && ['retina-desktop', 'retina-phone', 'large'].includes(condition ?? ''));
assert.ok(width === (condition === 'retina-phone' ? 375 : 1280));
const ratio = condition === 'large' ? 1 : 2;
const photoWidth = condition === 'large' ? 3200 : 800;
const photoHeight = condition === 'large' ? 2500 : 625;
const scale = Math.min(1, 1600 / photoWidth);
const drawingWidth = Math.round(photoWidth * scale);
const drawingHeight = Math.round(photoHeight * scale);
assert.ok(process.env.DATABASE_URL);
await setupDatabase();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const fixture = await seedDrawingFixture(pool);
await pool.query('UPDATE pieces SET slug=$1 WHERE id=$2', ['fixture', fixture.piece]);
const store = new PostgresPhotoDrawingStore(pool);
const browser = await chromium.launch();
const maker = await browser.newPage();
const { png, photo } = await maker.evaluate(({ w, h }) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < (w > 800 ? 12 : 90); i++) {
    ctx.strokeStyle = i % 2 ? '#ba4671' : '#2677bb';
    ctx.beginPath(); ctx.moveTo(i * w / (w > 800 ? 12 : 90), 0); ctx.lineTo(w - i * w / (w > 800 ? 22 : 160), h); ctx.stroke();
  }
  const png = c.toDataURL().split(',')[1]!;
  const gradient = ctx.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, '#a3c9eb'); gradient.addColorStop(1, '#366052');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
  return { png, photo: c.toDataURL('image/jpeg', .9).split(',')[1]! };
}, { w: photoWidth, h: photoHeight });
const photoBytes = Buffer.from(photo, 'base64');
await maker.close();
await pool.query('INSERT INTO photo_drawings (piece_id,photo_file_id,png,revision,artist_id,marks) VALUES ($1,$2,$3,1,$4,NULL)',
  [fixture.piece, fixture.file, Buffer.from(png, 'base64'), fixture.owner]);

const server = await createServer({
  configFile: false,
  define: { 'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify('fixture') },
  resolve: { alias: { '@clerk/react': fileURLToPath(new URL('./overlay.clerk.ts', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 4219, strictPort: true },
  plugins: [{ name: 'photo-drag-fixture',
    transform(code, id) {
      if (id.endsWith('/photoSurfaceSave.mount.tsx')) return code.replaceAll("'a'.repeat(32)", "'1'.repeat(32)");
    },
    configureServer(vite) {
    vite.middlewares.use((req, res, next) => {
      if (req.url === '/fixture') {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><html><head><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/photoSurfaceSave.mount.tsx"></script></body></html>');
      } else if (req.url?.startsWith('/files/')) {
        res.setHeader('Content-Type', 'image/jpeg');
        res.end(photoBytes);
      } else if (req.url === '/api/photo/pieces/fixture/drawing') {
        void (async () => {
          res.setHeader('Content-Type', 'application/json');
          if (req.method === 'POST') {
            const chunks: Buffer[] = []; for await (const chunk of req) chunks.push(Buffer.from(chunk));
            const body = JSON.parse(Buffer.concat(chunks).toString()) as Omit<DrawingSave, 'png' | 'base'> & { png: string; base: string };
            const result = await store.save('fixture', fixture.owner, Number(req.headers['x-drawing-revision']),
              { ...body, png: Buffer.from(body.png, 'base64'), base: body.base === 'keep' || body.base === 'none' ? body.base : Buffer.from(body.base, 'base64') }, fixture.file);
            if (result !== 'saved') { res.statusCode = 409; res.end('{}'); return; }
            const saved = (await store.read('fixture', fixture.owner))!;
            res.end(JSON.stringify({ revision: saved.revision }));
          } else {
            const d = (await store.read('fixture', fixture.owner))!;
            res.end(JSON.stringify({ ...d, png: d.png?.toString('base64') ?? null, base: d.base?.toString('base64') ?? null }));
          }
        })().catch(error => { console.error(error); res.statusCode = 500; res.end('{}'); });
      } else next();
    });
  }}],
});
const errors: string[] = [];
try {
  await server.listen();
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: ratio });
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:4219/fixture');
  const button = (n: string) => page.getByRole('button', { name: n, exact: true });
  const canvas = page.locator('.photo-drawing-canvas');
  const borders = page.locator('.photo-drawing-selection rect');
  await button('Save drawing').waitFor();
  await page.waitForFunction(() => !document.querySelector<HTMLButtonElement>('[aria-label="Save drawing"]')?.disabled);
  const pos = async (x: number, y: number) => {
    const b = (await canvas.boundingBox())!;
    return { x: b.x + b.width * x / drawingWidth, y: b.y + b.height * y / drawingHeight };
  };
  async function click(x: number, y: number) { const p = await pos(x, y); await page.mouse.click(p.x, p.y); }
  async function drag(x: number, y: number, xx: number, yy: number) {
    const a = await pos(x, y), b = await pos(xx, yy);
    await page.mouse.move(a.x, a.y); await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 8 }); await page.mouse.up();
  }
  async function save() { await button('Save drawing').click(); await page.getByText('Drawing saved.', { exact: true }).waitFor(); }
  async function boxes() { return borders.evaluateAll(els => els.map(e => ({ x: Number(e.getAttribute('x')), y: Number(e.getAttribute('y')) }))); }

  await button('Line').click();
  await drag(drawingWidth * 150 / 800, drawingHeight * 125 / 625,
    drawingWidth * 250 / 800, drawingHeight * 125 / 625);
  await save();
  await page.reload();
  await button('Save drawing').waitFor();
  await page.waitForFunction(() => !document.querySelector<HTMLButtonElement>('[aria-label="Save drawing"]')?.disabled);
  await button('Cursor').click();
  const x = drawingWidth * 200 / 800, y = drawingHeight * 125 / 625;
  if (name === 'D') { await button('Layers').click(); await button('Line 1').click(); await button('Layers').click(); }
  else await click(x, y);
  assert.equal((await boxes()).length, 1, 'selected before drag');
  const beforeRecord = (await store.read('fixture', fixture.owner))!;
  const before = beforeRecord.marks[0]!.points;
  const a = await pos(x, y);
  const b = (await canvas.boundingBox())!;
  const target = { x: a.x + b.width * .125, y: a.y + b.height * .112 };
  const intended = { x: (target.x - a.x) * drawingWidth / b.width,
    y: (target.y - a.y) * drawingHeight / b.height };
  await page.mouse.move(a.x, a.y); await page.mouse.down();
  await page.mouse.move(target.x, target.y, { steps: 8 });
  const during = await boxes();
  await page.mouse.up();
  await save();
  const after = (await store.read('fixture', fixture.owner))!.marks[0]!.points;
  const delta = { x: after[0]!.x - before[0]!.x, y: after[0]!.y - before[0]!.y };
  console.log(JSON.stringify({ name, condition, width, ratio, photoWidth, drawingWidth, drawingHeight,
    before: before[0], after: after[0], intended, delta, borderDuringMove: during.length === 1, errors }));
  assert.ok(during.length === 1 && Math.abs(delta.x - intended.x) < 2 && Math.abs(delta.y - intended.y) < 2,
    'stored delta must match converted pointer delta');
} finally { await server.close(); await browser.close(); await pool.end(); }
