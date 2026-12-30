import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '@playwright/test';

const server = await createServer({
  configFile: false,
  define: { 'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify('fixture') },
  resolve: { alias: { '@clerk/react': fileURLToPath(new URL('./overlay.clerk.ts', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 4219, strictPort: true },
  plugins: [{ name: 'photo-save-fixture', configureServer(vite) {
    vite.middlewares.use((req, res, next) => {
      if (req.url === '/fixture') {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><html><head><link rel="stylesheet" href="/src/web/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/photoSurfaceSave.mount.tsx"></script></body></html>');
      } else if (req.url?.startsWith('/files/')) {
        res.setHeader('Content-Type', 'image/svg+xml');
        res.end('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="625"><rect width="800" height="625" fill="#2468ac"/></svg>');
      } else next();
    });
  }}],
});
await server.listen();
const browser = await chromium.launch();
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 1100 }, hasTouch: width === 375 });
    let record: Record<string, unknown> = { png: null, base: null, marks: [], baseErase: [], baseHidden: false,
      background: { colour: '#ffffff', opacity: 100 } };
    let revision = 0;
    await page.route('**/api/photo/pieces/fixture/drawing', async route => {
      if (route.request().method() === 'POST') {
        record = route.request().postDataJSON() as Record<string, unknown>;
        await route.fulfill({ json: { revision: ++revision } });
      } else await route.fulfill({ json: { owner: true, canSave: true, revision, ...record } });
    });
    await page.goto('http://127.0.0.1:4219/fixture');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const canvas = page.locator('.photo-drawing-canvas');
    await button('Save drawing').waitFor();
    await page.waitForFunction(() => !document.querySelector<HTMLButtonElement>('[aria-label="Save drawing"]')?.disabled);
    const pos = async (x: number, y: number) => {
      const b = (await canvas.boundingBox())!;
      return { x: b.x + x * b.width / 800, y: b.y + y * b.height / 625 };
    };
    async function click(x: number, y: number, key?: 'Shift' | 'Control' | 'Meta') {
      const p = await pos(x,y);
      if (key) await page.keyboard.down(key);
      await page.mouse.click(p.x,p.y);
      if (key) await page.keyboard.up(key);
    }
    async function drag(x: number, y: number, xx: number, yy: number, key?: 'Shift' | 'Alt' | 'Control') {
      const a = await pos(x,y), b = await pos(xx,yy);
      if (key) await page.keyboard.down(key);
      await page.mouse.move(a.x,a.y); await page.mouse.down();
      await page.mouse.move(b.x,b.y,{steps: 6}); await page.mouse.up();
      if (key) await page.keyboard.up(key);
    }
    async function save() {
      await button('Save drawing').click();
      await page.getByText('Drawing saved.', { exact: true }).waitFor();
    }
    const sized = ['Pencil', 'Paint', 'Line', 'Rectangle', 'Circle'] as const;
    for (const [i, name] of sized.entries()) {
      await button(name).click();
      await button('Layers').click();
      const slider = page.getByRole('slider', { name: name + ' size' });
      await slider.scrollIntoViewIfNeeded();
      assert.ok(await slider.isVisible());
      assert.ok(await slider.evaluate(el => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      }), name + ' slider is covered');
      if (width === 375) await slider.tap();
      await slider.fill(String(6 + i));
      await button('Layers').click();
      await drag(100 + i * 110, 100, 150 + i * 110, 140);
      if (i >= 2) assert.equal(await button('Cursor').getAttribute('aria-pressed'), 'true');
      else assert.equal(await button(name).getAttribute('aria-pressed'), 'true');
    }
    await save();
    const measured = record.marks as { width: number; points: {x:number;y:number}[] }[];
    assert.equal(measured.length, 5);
    for (let i = 0; i < measured.length; i++)
      assert.ok(Math.abs(measured[i]!.width / measured[0]!.width - (6 + i) / 6) < .01);
    for (const name of sized) {
      await button(name).click();
      assert.equal(await page.getByRole('slider', { name: name + ' size' }).inputValue(), String(6 + sized.indexOf(name)));
    }
    await button('Rectangle').click();
    await drag(100, 250, 180, 290, 'Shift');
    assert.equal(await button('Cursor').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('.photo-drawing-selection circle').count(), 4);
    await click(700, 550);
    await button('Circle').click();
    await drag(300, 250, 380, 290, 'Shift');
    await button('Rectangle').click();
    await drag(500, 250, 580, 290, 'Alt');
    await button('Pencil').click();
    await drag(100, 500, 180, 510);
    assert.equal(await button('Pencil').getAttribute('aria-pressed'), 'true');
    await save();
    const shapes = record.marks as { points: {x:number;y:number}[] }[];
    for (const shape of shapes.slice(5, 7)) {
      const [a,b] = shape.points;
      assert.ok(Math.abs(Math.abs(b!.x-a!.x)-Math.abs(b!.y-a!.y)) < 1);
    }
    assert.equal(shapes.length, 9); // Cursor press created nothing.
    const [a,b] = shapes[7]!.points;
    assert.ok(Math.abs(Math.abs(b!.x-a!.x)-Math.abs(b!.y-a!.y)) > 20);
    record = { png: null, base: null, marks: [], baseErase: [], baseHidden: false,
      background: { colour: '#ffffff', opacity: 100 } };
    revision = 0;
    await page.reload();
    await button('Save drawing').waitFor();
    await page.waitForFunction(() => !document.querySelector<HTMLButtonElement>('[aria-label="Save drawing"]')?.disabled);
    await button('Pencil').click();
    await page.getByRole('slider', { name: 'Pencil size' }).fill('8');
    await drag(100,100,200,100);
    await button('Line').click();
    assert.equal(await page.getByRole('slider', { name: 'Line size' }).inputValue(), '2');
    await drag(300,200,400,200);
    await button('Rectangle').click(); await drag(500,300,580,360);
    await button('Circle').click(); await drag(100,350,180,430); await button('Circle').click(); await drag(300,400,340,440,'Alt');
    await save();
    type M = { id: number; points: {x:number;y:number}[]; width:number; colour:string; circleBox?:boolean };
    let marks = record.marks as M[];
    assert.equal(marks.length,5);
    assert.ok(Math.abs(marks[0]!.width / marks[1]!.width - 4) < .01);
    assert.equal(marks[3]!.circleBox,true);
    assert.ok(Math.abs(marks[3]!.points[0]!.x - 100) < 3);
    assert.ok(Math.abs(marks[4]!.points[0]!.x - 260) < 3);
    assert.equal(await button('Cursor').getAttribute('aria-pressed'), 'true');
    for (const key of ['Control','Meta','Shift'] as const) {
      await click(150,100); await click(350,200,key);
      assert.equal(await page.locator('.photo-drawing-selection circle').count(),4);
      await click(350,200,key); await click(150,100,key);
    }
    await drag(70,70,430,230);
    await drag(480,280,600,380,'Shift');
    await drag(150,100,170,120);
    await save();
    marks = record.marks as M[];
    assert.ok(Math.abs(marks[0]!.points[0]!.x - 120) < 3);
    assert.ok(Math.abs(marks[1]!.points[0]!.x - 320) < 3);
    await button('Colour').click();
    await page.getByRole('textbox',{name:'Hex colour'}).fill('#ff0000');
    await page.getByRole('textbox',{name:'Hex colour'}).press('Tab');
    await button('Close colour picker').click();
    await button('Undo').click(); await button('Redo').click();
    await drag(65,65,610,390);
    await save();
    const beforeResize = structuredClone(record.marks) as M[];
    const box = await page.locator('.photo-drawing-selection rect').evaluate(el => ({
      x: Number(el.getAttribute('x')), y: Number(el.getAttribute('y')), w: Number(el.getAttribute('width')), h: Number(el.getAttribute('height'))
    }));
    await drag(box.x+box.w,box.y+box.h,box.x+box.w*1.15,box.y+box.h*1.15,'Shift');
    await save();
    marks = record.marks as M[];
    assert.ok(marks.slice(0,3).every(m => m.colour === '#ff0000'));
    const ratioX = (marks[1]!.points[0]!.x - marks[0]!.points[0]!.x) /
      (beforeResize[1]!.points[0]!.x - beforeResize[0]!.points[0]!.x);
    const ratioY = (marks[2]!.points[0]!.y - marks[0]!.points[0]!.y) /
      (beforeResize[2]!.points[0]!.y - beforeResize[0]!.points[0]!.y);
    assert.ok(ratioX > 1.05 && Math.abs(ratioX - ratioY) < .02);
    await button('Undo').click(); await save();
    assert.deepEqual(record.marks, beforeResize);
    console.log(width, 'selection, sizes, circles, colour and resize passed');
    const base = await page.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 800; c.height = 625;
      const ctx = c.getContext('2d')!; ctx.fillStyle = '#ff0000'; ctx.fillRect(550,450,50,50);
      return c.toDataURL().split(',')[1]!;
    });
    record = { base, png: base, marks: [{ id: 1, kind: 'line', points: [{x:100,y:100},{x:200,y:100}],
      width: 2, colour: '#000000', hidden: false, erase: [] }], baseErase: [], baseHidden: false,
      background: { colour: '#ffffff', opacity: 100 } };
    await page.reload();
    await button('Save drawing').waitFor();
    await page.waitForFunction(() => Boolean(document.querySelector<HTMLCanvasElement>('.photo-drawing-canvas')?.getContext('2d')?.getImageData(575,475,1,1).data[3]));
    await button('Cursor').click();
    await click(575,475);
    await click(150,100,'Control');
    await drag(575,475,585,485);
    await canvas.focus(); await page.keyboard.press('ArrowRight');
    await save();
    const transform = record.baseTransform as { x: number; y: number };
    assert.ok(Math.abs(transform.x - 11) < 3 && Math.abs(transform.y - 10) < 3);
    assert.ok(Math.abs((record.marks as M[])[0]!.points[0]!.x - 111) < 3);
    await button('Layers').click();
    await page.getByTitle('Hide Earlier drawing').click(); await page.getByTitle('Show Earlier drawing').click();
    await button('Layers').click();
    await button('Eraser').click(); await drag(580,480,590,480);
    await button('Undo').click();
    await button('Layers').click(); await button('Delete layer Earlier drawing').click();
    await button('Undo').click(); await button('Layers').click();
    console.log(width, 'base selection, group movement, nudge, visibility, erase and delete passed');

    await page.close();
  }
} finally { await browser.close(); await server.close(); }
