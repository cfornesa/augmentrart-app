import { expect, test } from '@playwright/test';
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';

test('room capture includes live pieces, labels and controls at viewport widths', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Run the three widths once.');
  const three = (await build({ stdin: { contents: "import * as THREE from 'three'; window.THREE=THREE", resolveDir: process.cwd() },
    bundle: true, format: 'iife', write: false })).outputFiles[0]!.text;
  await page.route('https://fixture.test/three.js', route => route.fulfill({ contentType: 'application/javascript', body: three }));
  const fixtures = [
    { title: 'Canvas', htmlCode: '<canvas width="320" height="200"></canvas>', generatedCode: "const c=document.querySelector('canvas').getContext('2d');c.fillStyle='#ff0000';c.fillRect(0,0,320,200)" },
    { title: 'Three', htmlCode: '<script src="https://fixture.test/three.js"></script><canvas></canvas>', generatedCode: "const r=new THREE.WebGLRenderer({canvas:document.querySelector('canvas')});r.setSize(320,200);const s=new THREE.Scene(),c=new THREE.PerspectiveCamera(60,1.6,.1,100);c.position.z=3;s.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial({color:0x00ff00})));function tick(){r.render(s,c);requestAnimationFrame(tick)}tick()" },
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
      await label.focus();
      await expect(label).toBeFocused();
      const labelBox = await label.boundingBox();
      expect(labelBox!.height).toBeGreaterThanOrEqual(44);
      expect(labelBox!.width).toBeGreaterThanOrEqual(44);
      await label.dispatchEvent('click');
      const dialog = page.getByRole('dialog', { name: 'Artwork full view' });
      if (await dialog.count()) await dialog.getByRole('button', { name: 'Close' }).click();
      await expect(scene.locator('iframe[title="' + fixture.title + '"]')).toBeAttached();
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
      expect(counts[fixtures.indexOf(fixture)]).toBeGreaterThan(100);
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
