import { readFile } from 'node:fs/promises';
import { chromium, expect, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { createServer } from 'vite';
import { stripTypeScriptTypes } from 'node:module';
import { buildPieceDocument } from '../src/core/pieceDocument.js';
import { createHandGrammar, type HandSample } from '../src/core/handGrammar.js';

// Compare the passing zoom and release sequences with the pinned implementation.
const source = execFileSync('git', ['show', 'origin/main:src/core/handGrammar.ts'], { encoding: 'utf8' });
const original = await import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(source)).toString('base64')) as { createHandGrammar: typeof createHandGrammar };
const before = original.createHandGrammar(), after = createHandGrammar();
const base: HandSample = { present: true, x: .5, y: .5, palmScale: .2, pinch: true, pinchRatio: .4, pointing: true };
for (const [sample, now] of [[base, 0], [base, 160], [{ ...base, palmScale: .204 }, 180],
  [{ ...base, palmScale: .24 }, 200], [{ ...base, pinch: false, pinchRatio: .8 }, 220],
  [{ ...base, present: false }, 500]] as [HandSample, number][]) {
  const a = before(sample, now), b = after(sample, now);
  expect(b.zoom).toBe(a.zoom);
  if (now >= 220) { expect(b.x).toBe(0); expect(b.y).toBe(0); expect(b.zoom).toBe(0); }
}
console.log('Pinned zoom and release comparison passed, including .018 threshold and .12 cap');

const server = await createServer({
  server: { host: '127.0.0.1', port: 4317, strictPort: true },
  plugins: [{
    name: 'hand-proof-identity', enforce: 'pre',
    resolveId(id) { if (id === '@clerk/react') return '\0hand-proof-identity'; },
    load(id) {
      if (id !== '\0hand-proof-identity') return;
      return 'export const useAuth=()=>({isLoaded:true,isSignedIn:false,getToken:async()=>null});' +
        'export const useUser=()=>({isLoaded:true,isSignedIn:false,user:null});' +
        'export const useClerk=()=>({}); export const Show=()=>null,UserProfile=()=>null,SignUp=()=>null,SignIn=()=>null,ClerkProvider=()=>null;';
    }
  }]
});
await server.listen();
const browser = await chromium.launch({ ...(process.env.F9_CHROME_PROOF ? { channel: 'chrome', headless: false } : {}), args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const url = 'http://127.0.0.1:4317';
async function capturePixels(page: Page, savePath?: string) {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Take screenshot' }).click();
  const download = await pending;
  if (savePath) await download.saveAs(savePath);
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
type SimWindow = Window & { handInput?: (sample: Record<string, unknown>) => void; gestureLog?: unknown[] };
async function send(page: Page, sample: Partial<HandSample> = {}) {
  await page.evaluate(input => {
    const s = input;
    (window as SimWindow).handInput?.({ points: s.present === false ? undefined : [{ x: 1-s.x, y: s.y, z: 0 }],
      palmScale: s.palmScale, pinch: s.pinch, pinchRatio: s.pinchRatio, pointing: s.pointing, now: performance.now() });
  }, { ...base, ...sample });
}
async function roomTransform(page: Page) {
  return page.locator('.room-world').evaluate(el => (el as HTMLElement).style.transform);
}
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 800 }, permissions: ['camera'] });
    await page.route('**/api/**', route => {
      const path = new URL(route.request().url()).pathname;
      const piece = { slug: 'test', title: 'Test piece', description: '', artist: { slug: 'artist', name: 'Artist' }, updatedAt: '', thumbnailUrl: null };
      const body = path === '/api/pieces' ? { pieces: [piece], total: 1, limit: 100, offset: 0 }
        : path === '/api/pieces/test' ? { piece: { ...piece, version: { versionNumber: 1, htmlCode: '<p>Test</p>', cssCode: '', generatedCode: '' } } }
        : { look: null };
      return route.fulfill({ json: body });
    });
    page.on('pageerror', error => console.error('Room page error:', error.message));
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = 640; canvas.height = 480;
        const context = canvas.getContext('2d')!;
        context.fillStyle = '#ff00ff'; context.fillRect(0, 0, 320, 480);
        context.fillStyle = '#00ffff'; context.fillRect(320, 0, 320, 480);
        return canvas.captureStream(10);
      };
    });
    await page.goto(url + '/room');
    await expect(page.locator('.room-world')).toBeVisible();
    // Read the painted scene, using a distinct background to expose any gaps.
    const world = page.locator('.room-world');
    const originalTransform = await roomTransform(page);
    await page.locator('.room-scene').evaluate(el => { (el as HTMLElement).style.background = '#00ff00'; });
    async function paintedHeading(heading: number, camera: boolean) {
      await world.evaluate((el, { transform, heading }) => {
        (el as HTMLElement).style.transform = transform.replace(/rotateY\([^)]*\)/, 'rotateY(' + heading + 'deg)');
      }, { transform: originalTransform, heading });
      const png = await page.locator('.room-scene').screenshot({
        path: [135, 180].includes(heading) ? '/private/tmp/s13-f9-' + width + '-' + heading + '-' + (camera ? 'on' : 'off') + '.png' : undefined
      });
      const counts = await page.evaluate(async data => {
        const img = new Image();
        img.src = 'data:image/png;base64,' + data;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = img.width; canvas.height = img.height;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        const pixels = ctx.getImageData(0, 0, img.width, img.height).data;
        let marker = 0, feed = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i]!, g = pixels[i+1]!, b = pixels[i+2]!;
          if (r < 10 && g > 245 && b < 10) marker++;
          if ((r > 235 && g < 20 && b > 235) || (r < 20 && g > 235 && b > 235)) feed++;
        }
        return { marker, feed };
      }, png.toString('base64'));
      console.log(width + ' heading ' + heading + ' camera ' + camera + ' painted pixels ' + JSON.stringify(counts));
      expect(counts.marker).toBe(0);
      if (camera) await expect(page.locator('.room-camera-wall video')).toBeVisible();
    }
    for (const heading of [0, 70, 95, 135, 180, 225, 270, 315]) await paintedHeading(heading, false);
    await world.evaluate((el, transform) => { (el as HTMLElement).style.transform = transform; }, originalTransform);
    await expect(page.getByRole('button', { name: 'Gyroscope' })).toHaveCount(0);

    await page.evaluate(async () => {
      const path = '/src/web/sharedTracking.ts';
      const { sharedTracking } = await import(path);
      sharedTracking.subscribe = async (_stream: MediaStream, _assets: unknown, listener: (sample: Record<string, unknown>) => void) => {
        (window as SimWindow).handInput = listener;
        return () => { delete (window as SimWindow).handInput; };
      };
    });
    await page.getByRole('button', { name: 'Hand gesture guide' }).click();
    for (const title of ['Look', 'Move', 'Orbit', 'Zoom', 'Stop safely']) {
      await expect(page.getByRole('img', { name: title + ' hand illustration' })).toBeVisible();
      if (title !== 'Stop safely') await page.getByRole('button', { name: 'Next', exact: true }).click();
    }
    await page.getByRole('button', { name: 'Close guide' }).click();
    const start = page.getByRole('button', { name: 'Start camera', exact: true });
    const offPixels = await capturePixels(page, process.env.F9_CHROME_PROOF ? '/private/tmp/s13-f9-' + width + '-room-shot.png' : undefined);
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
    for (const heading of [135, 180]) await paintedHeading(heading, true);
    await world.evaluate((el, transform) => { (el as HTMLElement).style.transform = transform; }, originalTransform);
    await page.locator('.room-scene').evaluate(el => { (el as HTMLElement).style.background = ''; });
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
    await page.getByRole('button', { name: 'Start hand navigation' }).click();
    const pill = page.locator('.hand-status-pill');
    await expect(pill).toHaveText('NO HAND SEEN');
    await send(page, { pinch: false, pinchRatio: 1 });
    await expect(pill).toHaveText('HAND STEERING READY');
    const initial = await roomTransform(page);
    await send(page, { x: .6, y: .6, pinch: false, pinchRatio: 1 });
    await expect(pill).toHaveText('Look');
    await expect.poll(() => roomTransform(page)).not.toBe(initial);
    const look = await roomTransform(page);
    expect(look).toContain('rotateX(5.54');
    expect(look).toContain('rotateY(8.71');
    await send(page, { pinch: false, pinchRatio: 1, pointing: true });
    await send(page);
    await page.waitForTimeout(170);
    await send(page, { pointing: false });
    await expect(pill).toHaveText('Move');
    const walkStart = await roomTransform(page);
    await send(page, { x: .8, y: .3, pointing: false });
    await page.waitForTimeout(60);
    const walk = await roomTransform(page);
    expect(walk).not.toBe(walkStart);
    await send(page, { x: .8, y: .3, pointing: false, palmScale: .204 });
    await expect(pill).toHaveText('Zoom');
    expect(await roomTransform(page)).toContain('translateZ(8px)');
    await send(page, { x: .8, y: .3, pointing: false, palmScale: .204 });
    const zoomWalk = await roomTransform(page);
    await page.waitForTimeout(45);
    expect(await roomTransform(page)).not.toBe(zoomWalk);
    const gap = await page.evaluate(async () => {
      const input = (window as SimWindow).handInput!;
      const sample = { points: [{ x: .2, y: .3, z: 0 }], palmScale: .204, pinch: true, pinchRatio: .4, pointing: false };
      input({ ...sample, now: performance.now() });
      input({ ...sample, points: undefined, now: performance.now() });
      const world = document.querySelector('.room-world') as HTMLElement;
      const before = world.style.transform, start = performance.now();
      await new Promise(resolve => setTimeout(resolve, 200));
      const after = world.style.transform, elapsed = performance.now() - start;
      input({ ...sample, now: performance.now() });
      return { before, after, elapsed };
    });
    expect(gap.after).toBe(gap.before);
    expect(gap.elapsed).toBeGreaterThanOrEqual(200);
    await expect(pill).toHaveText('Move');
    await send(page, { present: false });
    await page.waitForTimeout(400);
    await expect(pill).toHaveText('NO HAND SEEN');
    await send(page);
    await expect(pill).toHaveText('HAND STEERING READY');
    await page.waitForTimeout(170);
    await send(page);
    await expect(pill).toHaveText('Move');
    await send(page, { pinch: false, pinchRatio: 1, pointing: false });
    await expect(pill).toHaveText('HAND STEERING READY');
    await send(page, { pointing: false });
    await page.waitForTimeout(170);
    await send(page, { pointing: true });
    await expect(pill).toHaveText('Orbit');
    const orbitStart = await roomTransform(page);
    await send(page, { x: .8, pointing: true });
    await page.waitForTimeout(70);
    const orbit = await roomTransform(page);
    expect(orbit).not.toBe(orbitStart);
    const radius = (transform: string) => {
      const match = transform.match(/translate3d\(([-.\d]+)px, [^,]+, ([-.\d]+)px\)/)!;
      return Math.hypot(Number(match[1]), 500 - Number(match[2]));
    };
    expect(Math.abs(radius(orbit) - radius(orbitStart))).toBeLessThan(.02);
    expect(orbit.match(/rotateY\(([^)]+)\)/)?.[1]).not.toBe(orbitStart.match(/rotateY\(([^)]+)\)/)?.[1]);
    await send(page, { pinch: false, pinchRatio: 1 });
    await expect(pill).toHaveText('HAND STEERING READY');
    const stopped = await roomTransform(page);
    await page.waitForTimeout(70);
    expect(await roomTransform(page)).toBe(stopped);
    await page.waitForTimeout(300);
    await expect(pill).toHaveText('NO HAND SEEN');
    console.log(width + ': room Look 8.712°/5.544°, held Move, palm change, 200/400 ms gaps, Orbit arc, pill and release passed');
    await page.getByRole('button', { name: 'Stop hand navigation' }).click();
    await page.getByRole('button', { name: 'Stop camera' }).click();
    await page.getByRole('button', { name: 'Close Camera' }).click();
    await page.getByRole('button', { name: 'Close Piece controls' }).click();
    await expect(page.locator('.room-camera-wall video')).toHaveCount(0);
    await page.close();

    if (process.env.F9_CHROME_PROOF) continue;

    // Run the actual serialized world steering in an isolated sandbox.
    const piecePage = await browser.newPage({ viewport: { width, height: 800 } });
    const doc = buildPieceDocument({ title: '3D test', worldSteering: true, version: {
      htmlCode: '<model-viewer></model-viewer>', cssCode: '',
      generatedCode: "const model=document.querySelector('model-viewer');model.getCameraOrbit=()=>({theta:0,phi:1.5,radius:5});"
    } });
    await piecePage.setContent('<iframe sandbox="allow-scripts" title="3D test"></iframe>');
    await piecePage.locator('iframe').evaluate((el, html) => { (el as HTMLIFrameElement).srcdoc = html; }, doc);
    const frame = piecePage.frameLocator('iframe');
    await expect(frame.locator('model-viewer')).toBeAttached();
    async function frameSend(sample: Partial<HandSample>) {
      await piecePage.locator('iframe').evaluate((el, s) => {
        (el as HTMLIFrameElement).contentWindow!.postMessage({ type: 'augmentrart:hand', ...s, wrist: { x: s.x, y: s.y } }, '*');
      }, { ...base, ...sample });
    }
    await frameSend({ pinch: false, pinchRatio: 1 });
    await piecePage.waitForTimeout(30);
    await frameSend({ x: .6, y: .6, pinch: false, pinchRatio: 1 });
    await expect.poll(() => frame.locator('model-viewer').evaluate(el => (el as unknown as { cameraOrbit?: string }).cameraOrbit ?? '')).toContain('rad');
    const camera = await frame.locator('model-viewer').evaluate(el => (el as unknown as { cameraOrbit: string }).cameraOrbit);
    const [theta, phi] = camera.split(' ').map(v => parseFloat(v));
    expect(Math.abs(Math.abs(theta!) * 180 / Math.PI - 8.712)).toBeLessThan(.01);
    expect(Math.abs(Math.abs(phi! - 1.5) * 180 / Math.PI - 5.544)).toBeLessThan(.01);
    console.log(width + ': sandbox 3D Look 8.712°/5.544° passed');
    await piecePage.close();
  }
} finally {
  await browser.close();
  await server.close();
}
