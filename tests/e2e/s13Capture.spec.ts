import { chromium, expect, test } from '@playwright/test';
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';

for (const channel of ['chrome', 'chromium'] as const) for (const width of [375, 1280]) {
  test(`capture pixels ${channel} ${width}`, async ({ baseURL }, info) => {
    test.skip(info.project.name !== 'desktop', 'Run both browsers once.');
    const browser = await chromium.launch(channel === 'chrome' ? { channel: 'chrome' } : {});
    try {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      const three = (await build({ stdin: { contents: "import * as THREE from 'three'; window.THREE=THREE", resolveDir: process.cwd() }, bundle: true, format: 'iife', write: false })).outputFiles[0]!.text;
      const piece = { title: 'Three', slug: 'three', description: '', artist: { slug: 'artist', name: 'Artist' }, updatedAt: '2026-12-20', thumbnailUrl: null,
        htmlCode: '<script>' + three.replaceAll('</script', '<\\/script') + '</script><canvas></canvas>',
        cssCode: 'canvas{width:100%;height:100%;display:block}',
        generatedCode: "const r=new THREE.WebGLRenderer({antialias:true,canvas:document.querySelector('canvas')});r.setSize(320,200);const s=new THREE.Scene(),c=new THREE.PerspectiveCamera(60,1.6,.1,100);c.position.z=3;s.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial({color:0x00ff00})));function tick(){r.render(s,c);requestAnimationFrame(tick)}tick()" };
      await page.route('**/api/**', route => {
        const path = new URL(route.request().url()).pathname;
        return route.fulfill({ json: path === '/api/pieces/three' ? { piece: { ...piece, version: piece } } : path === '/api/pieces' ? { pieces: [piece], total: 1 } : { look: {} } });
      });
      async function pixels(bytes: Buffer, regions: { x: number; y: number; width: number; height: number }[]) {
        return page.evaluate(async ({ png, regions }) => {
          const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
          const canvas = document.createElement('canvas'); canvas.width = img.width; canvas.height = img.height;
          const ctx = canvas.getContext('2d')!; ctx.drawImage(img, 0, 0);
          return regions.map(r => {
            const x = Math.max(0, Math.round(r.x)), y = Math.max(0, Math.round(r.y));
            const w = Math.min(img.width - x, Math.round(r.width)), h = Math.min(img.height - y, Math.round(r.height));
            if (w <= 0 || h <= 0) return { colors: 0, green: 0 };
            const p = ctx.getImageData(x, y, w, h).data, colors = new Set<string>(); let green = 0;
            for (let i=0;i<p.length;i+=4) { colors.add(p[i]+','+p[i+1]+','+p[i+2]); if(p[i+1]!>200 && p[i]!<60 && p[i+2]!<60) green++; }
            return { colors: colors.size, green };
          });
        }, { png: bytes.toString('base64'), regions });
      }
      async function shot() {
        const [file] = await Promise.all([page.waitForEvent('download'), (await page.getByRole('dialog', { name: 'Artwork full view' }).count() ? page.getByRole('dialog', { name: 'Artwork full view' }) : page).getByRole('button', { name: 'Take screenshot' }).click()]);
        return readFile((await file.path())!);
      }
      await page.goto(baseURL + '/room');
      const scene = page.locator('.room-scene'); await expect(scene.locator('iframe')).toBeAttached();
      await page.waitForTimeout(1000);
      const bounds = (await scene.boundingBox())!;
      const boxes = await Promise.all([scene.locator('.room-slot__open').first().boundingBox(), scene.locator('.room-slot__surface').first().boundingBox()]);
      const result = await pixels(await shot(), boxes.map(b => ({ ...b!, x: b!.x-bounds.x, y: b!.y-bounds.y })));
      expect(result[0]!.colors).toBeGreaterThan(5);
      expect(result[1]!.green).toBeGreaterThan(100);
      await scene.getByRole('button', { name: 'Open Three' }).dispatchEvent('click');
      const dialog = page.getByRole('dialog', { name: 'Artwork full view' });
      await expect(dialog.getByText('Copy embed code (Custom)', { exact: true })).toBeVisible();
      await expect(dialog.getByText('Copy embed code (CMS)', { exact: true })).toBeVisible();
      const frame = page.locator('iframe').first(); await expect(frame).toBeVisible();
      const box = (await frame.boundingBox())!;
      for (let i=0;i<3;i++) {
        const [result] = await pixels(await shot(), [{ x: 0, y: 0, width: Math.round(box.width), height: Math.round(box.height) }]);
        expect(result!.colors).toBeGreaterThan(2); expect(result!.green).toBeGreaterThan(100);
      }
    } finally { await browser.close(); }
  });
}
