import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test.use({ channel: 'chrome', launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] } });

async function installGreenCamera(page: Page) {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 640; canvas.height = 480;
      const ctx = canvas.getContext('2d')!;
      const paint = () => { ctx.fillStyle = '#00ff00'; ctx.fillRect(0, 0, 640, 480); };
      paint();
      const stream = canvas.captureStream(15);
      const timer = window.setInterval(() => {
        if (stream.getTracks().every(track => track.readyState === 'ended')) window.clearInterval(timer);
        else paint();
      }, 60);
      return stream;
    };
  });
}

async function picture(page: Page) {
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Take screenshot' }).click();
  const file = await download;
  return (await readFile((await file.path())!)).toString('base64');
}

for (const width of [375, 1280]) for (const surface of ['piece', 'room'] as const) {
  test(`${surface} camera screenshot at ${width}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Widths are exercised explicitly.');
    page.on('pageerror', error => console.error('Page error:', error.message));
    await installGreenCamera(page);
    await page.setViewportSize({ width, height: 850 });
    const piece = { slug: 'camera-proof', title: 'Camera proof', description: '', updatedAt: '2026-12-20', thumbnailUrl: null, artist: { slug: 'artist', name: 'Artist' },
      htmlCode: '<div id="augmentrart-settings" data-piece-kind="2d" data-camera-overlay="on"></div><main style="position:absolute;inset:0;background:#ff0000"></main>', cssCode: '', generatedCode: '' };
    await page.route('**/api/**', route => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({ json: path === '/api/pieces/camera-proof' ? { piece: { ...piece, version: piece } } :
        path === '/api/pieces' ? { pieces: [{ ...piece, artist: piece.artist }], total: 1 } : { look: {} } });
    });
    await page.goto(surface === 'piece' ? '/view/camera-proof?form=immersive' : '/room');
    await page.locator('button[title="Camera controls"]').click();
    await page.getByRole('button', { name: 'Start camera' }).click();
    await expect(page.getByRole('button', { name: 'Stop camera' })).toBeVisible();
    await expect.poll(() => page.locator('video').evaluate(v => (v as HTMLVideoElement).readyState)).toBeGreaterThanOrEqual(2);
    await page.getByRole('slider', { name: 'Camera opacity' }).fill('100');
    const geometry = await page.locator('video').evaluate(v => {
      const r = v.getBoundingClientRect();
      const base = v.closest('.room-scene') ?? v.parentElement!.querySelector('iframe')!;
      const b = base.getBoundingClientRect();
      return { x: (r.left + r.width / 2 - b.left) / b.width, y: (r.top + r.height / 2 - b.top) / b.height };
    });
    await page.getByRole('button', { name: 'Close Camera' }).click();
    const on = await picture(page);
    if (surface === 'room') {
      const found = await page.evaluate(async png => {
        const image = new Image(); image.src = 'data:image/png;base64,' + png; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d')!; ctx.drawImage(image,0,0);
        const data = ctx.getImageData(0,0,canvas.width,canvas.height).data;
        for (let y=10;y<canvas.height-10;y++) for (let x=10;x<canvas.width-10;x++) {
          const i = (y*canvas.width+x)*4;
          if (data[i]! < 40 && data[i+1]! > 220 && data[i+2]! < 40) return { x: x/image.width, y: y/image.height };
        }
        return null;
      }, on);
      expect(found).not.toBeNull();
      if (found) { geometry.x = found.x; geometry.y = found.y; }
    }
    const pixel = async (png: string) => page.evaluate(async ({ png, geometry }) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
      const canvas = document.createElement('canvas'); canvas.width = img.width; canvas.height = img.height;
      const ctx = canvas.getContext('2d')!; ctx.drawImage(img, 0, 0);
      return [...ctx.getImageData(Math.floor(img.width * geometry.x), Math.floor(img.height * geometry.y), 1, 1).data];
    }, { png, geometry });
    const green = await pixel(on);
    expect(green[1]).toBeGreaterThan(220); expect(green[0]).toBeLessThan(40);
    await page.locator('button[title="Camera controls"]').click();
    await page.getByRole('button', { name: 'Stop camera' }).click();
    await page.getByRole('button', { name: 'Close Camera' }).click();
    const off = await picture(page);
    const noFeed = await pixel(off);
    expect(noFeed[1]).toBeLessThan(220);
    const secondOff = await picture(page);
    expect(await pixel(secondOff)).toEqual(noFeed);
  });
}
