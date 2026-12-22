import { chromium, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
async function capturePixels(page: Page) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Take screenshot' }).click();
  const download = await pending;
  const png = (await readFile((await download.path())!)).toString('base64');
  return page.evaluate(async data => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + data;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width; canvas.height = image.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const samples: number[][] = [];
    for (const y of [.15, .25, .35, .45, .55, .65, .75, .85]) for (const x of [.1, .2, .3, .4, .45, .55, .6, .7, .8, .9]) {
      const offset = (Math.floor(y * canvas.height) * canvas.width + Math.floor(x * canvas.width)) * 4;
      samples.push(Array.from(pixels.slice(offset, offset + 3)));
    }
    return samples;
  }, png);
}
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 800 }, permissions: ['camera'] });
    await page.addInitScript(() => {
      // A fixed two-colour stream makes the downloaded PNG independently testable.
      navigator.mediaDevices.getUserMedia = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = 640; canvas.height = 480;
        const context = canvas.getContext('2d')!;
        context.fillStyle = '#ff00ff'; context.fillRect(0, 0, 320, 480);
        context.fillStyle = '#00ffff'; context.fillRect(320, 0, 320, 480);
        return canvas.captureStream(10);
      };
    });
    await page.goto(process.env.HAND_TEST_URL ?? 'http://localhost:4317/room');
    await page.getByRole('button', { name: 'Hand gesture guide' }).click();
    for (const title of ['Look', 'Move', 'Orbit', 'Zoom', 'Stop safely']) {
      await expect(page.getByRole('img', { name: title + ' hand illustration' })).toBeVisible();
      if (title !== 'Stop safely') await page.getByRole('button', { name: 'Next', exact: true }).click();
    }
    await page.getByRole('button', { name: 'Close guide' }).click();
    const start = page.getByRole('button', { name: 'Start camera', exact: true });
    const offPixels = await capturePixels(page);
    await page.getByRole('button', { name: 'Camera controls', exact: true }).click();
    await start.click();
    await expect(page.locator('.room-camera-wall video')).toBeVisible();
    await expect.poll(() => page.locator('.room-camera-wall video').evaluate(v => (v as HTMLVideoElement).readyState)).toBeGreaterThan(1);
    const scene = await page.locator('.room-scene').boundingBox();
    const feed = await page.locator('.room-camera-wall video').boundingBox();
    expect(feed).toEqual(scene);
    await expect(page.locator('.room-back-wall')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(page.locator('.room-floor')).not.toHaveCSS('background-image', 'none');
    await expect(page.locator('.room-ceiling')).toHaveCSS('background-color', 'rgb(64, 58, 77)');
    const opacity = page.getByRole('slider', { name: 'Camera opacity' });
    await opacity.fill('50');
    await expect(page.locator('.room-camera-wall video')).toHaveCSS('opacity', '0.5');
    await opacity.fill('100');
    await page.getByRole('button', { name: 'Close Camera' }).click();
    await page.getByRole('button', { name: 'Close Piece controls' }).click();
    const onPixels = await capturePixels(page);
    const cyan = ([r, g, b]: number[]) => r! < 20 && g! > 235 && b! > 235;
    const magenta = ([r, g, b]: number[]) => r! > 235 && g! < 20 && b! > 235;
    // Solid room surfaces and pieces can cover the feed at the edges.
    const rowsWith = (start: number, end: number, matches: (p: number[]) => boolean) =>
      Array.from({ length: 8 }, (_, row) => onPixels.slice(row * 10 + start, row * 10 + end).some(matches)).filter(Boolean).length;
    expect(rowsWith(0, 5, cyan)).toBeGreaterThanOrEqual(2);
    expect(rowsWith(5, 10, magenta)).toBeGreaterThanOrEqual(2);
    expect(offPixels.some(p => cyan(p) || magenta(p))).toBe(false);
    await page.getByRole('button', { name: 'Camera controls', exact: true }).click();
    let unblock!: () => void;
    const gate = new Promise<void>(resolve => { unblock = resolve; });
    await page.route('**/vendor/instruments/model.task', async route => { await gate; await route.continue(); });
    await page.getByRole('button', { name: 'Start hand navigation' }).click();
    await expect(page.getByText('PREPARING HAND STEERING')).toBeVisible();
    unblock();
    await expect(page.getByText('HAND STEERING READY')).toBeVisible({ timeout: 45000 });
    await page.getByRole('button', { name: 'Stop hand navigation' }).click();
    await expect(page.getByText('HAND STEERING READY')).toHaveCount(0);
    await page.getByRole('button', { name: 'Stop camera' }).click();
    await page.getByRole('button', { name: 'Close Camera' }).click();
    await page.getByRole('button', { name: 'Close Piece controls' }).click();
    await expect(page.locator('.room-camera-wall video')).toHaveCount(0);
    const restoredPixels = await capturePixels(page);
    // Compare solid ceiling and floor samples. Live pieces can finish loading between captures.
    expect(restoredPixels.slice(0, 10)).toEqual(offPixels.slice(0, 10));
    expect(restoredPixels.slice(-10)).toEqual(offPixels.slice(-10));
    expect(restoredPixels.some(p => cyan(p) || magenta(p))).toBe(false);
    await expect(page.locator('.room-back-wall')).not.toHaveCSS('background-image', 'none');
    console.log(width + ' room feed, status and five guide visuals passed');
    await page.close();
  }
} finally { await browser.close(); }
