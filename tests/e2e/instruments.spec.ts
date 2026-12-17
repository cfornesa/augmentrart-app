import { test, expect, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { portableAssets } from '../../src/server/instrumentAssets.js';
import { buildPieceDownload } from '../../src/core/pieceDownload.js';

const evidence = process.env.INSTRUMENT_EVIDENCE_DIR || '/private/tmp/augmentrart-s8-09-evidence';
function piece(kind: string, binding = true) {
  return { slug: 'instrument-proof', title: 'Instrument proof', description: 'Local proof',
    artist: { slug: 'proof', name: 'Proof' }, version: {
      htmlCode: `<div id="augmentrart-settings" data-piece-kind="${kind}" ${binding ? 'data-instrument="synth" data-camera-overlay="on" data-hand-motion="on"' : ''}></div><p>Instrument proof</p>`,
      cssCode: '', generatedCode: "window.addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='augmentrart:hand')document.body.dataset.hand=String(e.data.present);if(e.source===parent&&e.data?.type==='augmentrart:note')document.body.dataset.note=String(e.data.midi)})"
    } };
}

async function installSolidCamera(page: Page) {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 640; canvas.height = 480;
      const context = canvas.getContext('2d')!;
      const paint = () => { context.fillStyle = '#00ff00'; context.fillRect(0, 0, 640, 480); };
      paint();
      const stream = canvas.captureStream(15);
      const state = window as unknown as { cameraStreams: MediaStream[] };
      (state.cameraStreams ??= []).push(stream);
      const timer = window.setInterval(() => {
        if (stream.getTracks().every(track => track.readyState === 'ended')) window.clearInterval(timer);
        else paint();
      }, 60);
      return stream;
    };
  });
}

async function nonCameraPixels(page: Page) {
  const room = page.locator('.immersive-gallery');
  await expect.poll(() => page.locator('video').evaluate(video => (video as HTMLVideoElement).readyState)).toBeGreaterThanOrEqual(2);
  const controls = await room.locator('.direction-buttons').boundingBox();
  const bounds = await room.boundingBox();
  if (!controls || !bounds) throw new Error('Gallery or direction controls missing');
  const screenshot = await room.screenshot({ scale: 'css' });
  return page.evaluate(async ({ png, controls, bounds }) => {
    const image = new Image(); image.src = 'data:image/png;base64,' + png; await image.decode();
    const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
    const context = canvas.getContext('2d')!; context.drawImage(image, 0, 0);
    const points: [number, number][] = [];
    for (const inset of [2, 8]) {
      for (const fraction of [0, .25, .5, .75, 1]) {
        const x = Math.round(inset + (image.width - 1 - 2 * inset) * fraction);
        const y = Math.round(inset + (image.height - 1 - 2 * inset) * fraction);
        points.push([x, inset], [x, image.height - 1 - inset], [inset, y], [image.width - 1 - inset, y]);
      }
    }
    return points.filter(([x, y]) => {
      const px = x + bounds.x, py = y + bounds.y;
      return !(px >= controls.x && px <= controls.x + controls.width && py >= controls.y && py <= controls.y + controls.height);
    }).map(([x, y]) => ({ x, y, rgb: [...context.getImageData(x, y, 1, 1).data].slice(0, 3) }))
      .filter(({ rgb }) => rgb[0] > 8 || rgb[1] < 247 || rgb[2] > 8);
  }, { png: screenshot.toString('base64'), controls, bounds });
}

for (const width of [375, 1280]) test(`gallery camera paints the room edges and corners at ${width}px`, async ({ page }) => {
  await installSolidCamera(page);
  const fixture = piece('2d');
  fixture.version.htmlCode = fixture.version.htmlCode.replace('data-hand-motion="on"', 'data-hand-motion="off"');
  await page.route('**/api/pieces/instrument-proof', route => route.fulfill({ json: { piece: fixture } }));
  await page.setViewportSize({ width, height: width === 375 ? 812 : 800 });
  await page.goto('/view/instrument-proof?form=immersive');
  await page.getByRole('button', { name: 'Start camera' }).click();
  await expect(page.getByRole('button', { name: 'Stop camera' })).toBeVisible();
  await page.getByRole('slider', { name: 'Camera opacity' }).fill('100');
  const pixels = await nonCameraPixels(page);
  expect(pixels, `Non-camera pixels at ${width}px`).toEqual([]);
  await page.getByRole('button', { name: 'Stop camera' }).click();
});

test('signed-in gallery camera walk', async ({ page }) => {
  await installSolidCamera(page);
  let fixture = piece('2d');
  await page.route('**/api/pieces/instrument-proof', route => route.fulfill({ json: { piece: fixture } }));
  const tracks = () => page.evaluate(() => (window as unknown as { cameraStreams: MediaStream[] })
    .cameraStreams.at(-1)!.getTracks().map(track => track.readyState));
  for (const placement of ['overlay', 'background'] as const) {
    fixture = piece('2d');
    fixture.version.htmlCode = fixture.version.htmlCode.replace('data-camera-overlay=',
      `data-camera-placement="${placement}" data-camera-overlay=`).replace('data-hand-motion="on"', 'data-hand-motion="off"');
    fixture.version.generatedCode += `;document.body.addEventListener('click', e => { const r = document.body.getBoundingClientRect(); document.body.dataset.clicked = Math.round(e.clientX - r.left) + ',' + Math.round(e.clientY - r.top); });`;
    await page.goto('/view/instrument-proof?form=immersive');
    const room = page.locator('.immersive-gallery');
    const room3d = room.locator('.gallery-room');
    const initial = await room3d.getAttribute('style');
    await expect(page.frameLocator('.gallery-art iframe').locator('body')).toBeVisible();
    const roomAppearance = () => room.evaluate(el => ['.gallery-room', '.gallery-wall', '.gallery-floor', '.gallery-ceiling', '.gallery-art'].map(selector => {
      const style = getComputedStyle(el.querySelector(selector)!);
      return [style.transform, style.transformStyle, style.backgroundImage, style.backgroundColor, style.border, style.boxShadow];
    }));
    const before = await roomAppearance();
    await page.getByRole('button', { name: 'Start camera' }).click();
    await expect(page.getByRole('button', { name: 'Stop camera' })).toBeVisible();
    await expect.poll(tracks).toEqual(['live']);
    const slider = page.getByRole('slider', { name: 'Camera opacity' });
    await expect(slider).toHaveValue(placement === 'overlay' ? '35' : '100');
    await slider.fill('100');
    expect(await nonCameraPixels(page)).toEqual([]);
    await slider.fill('72');
    await expect(page.locator('video')).toHaveCSS('opacity', '0.72');
    await page.getByRole('button', { name: 'Stop camera' }).click();
    await expect.poll(tracks).toEqual(['ended']);
    await expect(page.locator('video')).toHaveCount(0);
    expect(await roomAppearance()).toEqual(before);
    await page.getByRole('button', { name: 'Open artwork full view' }).click();
    await page.getByRole('button', { name: 'Start camera' }).click();
    await expect(page.getByRole('button', { name: 'Stop camera' })).toBeVisible();
    await expect.poll(tracks).toEqual(['live']);
    const overlayBody = page.frameLocator('.gallery-overlay iframe').locator('body');
    await overlayBody.click({ position: { x: 12, y: 12 } });
    await expect(overlayBody).toHaveAttribute('data-clicked', '12,12');
    await page.getByRole('button', { name: 'Close artwork' }).click();
    await expect.poll(tracks).toEqual(['ended']);
    await expect(page.locator('video')).toHaveCount(0);
    await room.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(room3d).not.toHaveAttribute('style', initial!);
    await page.getByRole('button', { name: 'Reset view' }).click();
    await expect(room3d).toHaveAttribute('style', initial!);
    const bounds = await room.boundingBox();
    if (!bounds) throw new Error('Gallery missing');
    await page.mouse.move(bounds.x + 12, bounds.y + 30); await page.mouse.down();
    await page.mouse.move(bounds.x + 42, bounds.y + 45); await page.mouse.up();
    await expect(room3d).not.toHaveAttribute('style', initial!);
    await page.getByRole('button', { name: 'Reset view' }).click();
    await expect(room3d).toHaveAttribute('style', initial!);
  }
});

test('camera covers every piece surface and opacity follows the viewer slider', async ({ page, context }) => {
  await context.grantPermissions(['camera']);
  await page.addInitScript(() => {
    const acquire = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    const state = window as unknown as { cameraStreams: MediaStream[]; refuseCamera: boolean };
    state.cameraStreams = [];
    navigator.mediaDevices.getUserMedia = async constraints => {
      if (state.refuseCamera) throw new DOMException('Denied', 'NotAllowedError');
      const stream = await acquire(constraints);
      state.cameraStreams.push(stream);
      for (const track of stream.getTracks()) {
        const stop = track.stop.bind(track);
        track.stop = () => { stop(); sessionStorage.setItem('camera-track', track.readyState); };
      }
      return stream;
    };
  });
  let fixture = piece('2d');
  await page.route('**/api/pieces/instrument-proof', route => route.fulfill({ json: { piece: fixture } }));
  const tracks = () => page.evaluate(() =>
    (window as unknown as { cameraStreams: MediaStream[] }).cameraStreams.at(-1)!.getTracks().map(t => t.readyState));
  const close = async () => {
    await page.getByRole('button', { name: 'Stop camera' }).click();
    await expect.poll(tracks).toEqual(['ended']);
    await expect(page.getByRole('slider', { name: 'Camera opacity' })).toHaveCount(0);
    await expect(page.locator('video')).toHaveCount(0);
  };
  for (const placement of ['overlay', 'background'] as const) {
    for (const form of ['regular', 'standalone', 'gallery', 'gallery-full', 'world'] as const) {
      fixture = piece(form === 'world' ? '3d' : '2d');
      fixture.version.htmlCode = fixture.version.htmlCode.replace('data-camera-overlay=', `data-camera-placement="${placement}" data-camera-overlay=`);
      const path = form === 'regular' ? '/piece/instrument-proof' : '/view/instrument-proof' + (form === 'standalone' ? '' : '?form=immersive');
      await page.goto(path);
      if (form === 'gallery-full') await page.getByRole('button', { name: 'Open artwork full view' }).click();
      await page.getByRole('button', { name: 'Start camera' }).click();
      await expect(page.getByRole('button', { name: 'Stop camera' })).toBeVisible();
      await expect.poll(tracks).toEqual(['live']);
      const slider = page.getByRole('slider', { name: 'Camera opacity' });
      await expect(slider).toHaveValue(placement === 'overlay' ? '35' : '100');
      const bounds = await page.locator('video').evaluate(video => {
        const rect = (el: Element) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return { x, y, width, height };
        };
        const frame = video.parentElement!.querySelector('iframe')!;
        const gallery = document.querySelector('.immersive-gallery');
        return { video: rect(video), frame: rect(frame), gallery: gallery && rect(gallery), opacity: getComputedStyle(video).opacity };
      });
      expect(bounds.video).toEqual(bounds.frame);
      if (form === 'gallery' || form === 'gallery-full') expect(bounds.video).toEqual(bounds.gallery);
      expect(bounds.opacity).toBe(placement === 'overlay' ? '0.35' : '1');
      await slider.fill('72');
      await expect(page.locator('video')).toHaveCSS('opacity', '0.72');
      await expect(page.frameLocator('iframe').last().locator('body')).toHaveAttribute('data-hand', /true|false/);
      expect(await page.locator('iframe').last().getAttribute('sandbox')).toBe('allow-scripts');
      if (form === 'gallery-full') {
        await page.getByRole('button', { name: 'Close artwork' }).click();
        await expect.poll(tracks).toEqual(['ended']);
        await expect(page.locator('video')).toHaveCount(0);
      } else if (form === 'world') {
        await page.goto('/');
        expect(await page.evaluate(() => sessionStorage.getItem('camera-track'))).toBe('ended');
        continue;
      } else await close();
      await page.evaluate(() => { (window as unknown as { refuseCamera: boolean }).refuseCamera = true; });
      await page.getByRole('button', { name: 'Start camera' }).click();
      await expect(page.getByRole('status').filter({ hasText: 'Camera unavailable' })).toBeVisible();
      await expect(page.locator('video')).toHaveCount(0);
    }
  }
});

test('camera stops when its video disconnects in regular, gallery and world views', async ({ page, context }) => {
  const folder = process.env.INSTRUMENT_EVIDENCE_DIR || '/private/tmp/augmentrart-s8-14-evidence';
  await mkdir(folder, { recursive: true });
  const width = page.viewportSize()!.width;
  await context.grantPermissions(['camera']);
  await page.addInitScript(() => {
    const acquire = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    const state = window as unknown as { cameraStreams: MediaStream[]; refuseCamera: boolean };
    state.cameraStreams = [];
    navigator.mediaDevices.getUserMedia = async constraints => {
      if (state.refuseCamera) throw new DOMException('Denied', 'NotAllowedError');
      const stream = await acquire(constraints);
      state.cameraStreams.push(stream);
      return stream;
    };
  });
  let fixture = piece('2d');
  await page.route('**/api/pieces/instrument-proof', route => route.fulfill({ json: { piece: fixture } }));
  const tracks = () => page.evaluate(() =>
    (window as unknown as { cameraStreams: MediaStream[] }).cameraStreams.at(-1)!.getTracks().map(track => track.readyState));
  const start = async () => {
    await page.getByRole('button', { name: 'Start camera' }).click();
    await expect(page.getByRole('button', { name: 'Stop camera' })).toBeVisible();
    await expect.poll(tracks).toEqual(['live']);
  };
  const stopped = async () => {
    await expect(page.getByRole('button', { name: 'Start camera' })).toBeVisible();
    await expect.poll(tracks).toEqual(['ended']);
  };
  await page.goto('/piece/instrument-proof');
  await start();
  await page.getByRole('button', { name: 'Stop camera' }).click();
  await stopped();
  await page.evaluate(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      return new Promise<void>(resolve => {
        (window as unknown as { finishPlay: () => void }).finishPlay = resolve;
      });
    };
    (window as unknown as { restorePlay: () => void }).restorePlay = () => { HTMLMediaElement.prototype.play = play; };
  });
  await page.getByRole('button', { name: 'Start camera' }).click();
  await expect.poll(tracks).toEqual(['live']);
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await page.evaluate(() => {
    const state = window as unknown as { finishPlay: () => void; restorePlay: () => void };
    state.restorePlay(); state.finishPlay();
  });
  await stopped();
  await page.goto('/view/instrument-proof?form=immersive');
  await page.getByRole('button', { name: 'Open artwork full view' }).click();
  await start();
  await page.screenshot({ path: `${folder}/${width}-gallery-open.png` });
  const before = await tracks();
  await page.getByRole('button', { name: 'Close artwork' }).click();
  await stopped();
  const after = await tracks();
  const label = await page.getByRole('button', { name: 'Start camera' }).textContent();
  await writeFile(`${folder}/${width}-gallery-tracks.json`, JSON.stringify({ before, after, label }, null, 2));
  await page.screenshot({ path: `${folder}/${width}-gallery-closed.png` });
  fixture = piece('3d');
  await page.goto('/view/instrument-proof?form=immersive');
  await start();
  await page.evaluate(() => {
    const stream = (window as unknown as { cameraStreams: MediaStream[] }).cameraStreams.at(-1)!;
    for (const track of stream.getTracks()) {
      const stop = track.stop.bind(track);
      track.stop = () => { stop(); sessionStorage.setItem('world-track-state', track.readyState); };
    }
  });
  await page.goto('/');
  expect(await page.evaluate(() => sessionStorage.getItem('world-track-state'))).toBe('ended');
  fixture = piece('2d');
  await page.goto('/piece/instrument-proof');
  await page.evaluate(() => { (window as unknown as { refuseCamera: boolean }).refuseCamera = true; });
  await page.getByRole('button', { name: 'Start camera' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Camera unavailable' })).toBeVisible();
  await page.getByRole('button', { name: 'Piano', exact: true }).click();
  await page.getByRole('button', { name: 'C', exact: true }).first().click();
  await page.keyboard.press('s');
});

test('instrument views, refusal, load rule and offline downloads', async ({ page, context }, info) => {
  await mkdir(evidence, { recursive: true });
  const version = piece('2d').version;
  const base = { title: 'Proof', version, view: 'regular' as const, pieceUrl: 'http://localhost/piece/instrument-proof' };
  await writeFile(`${evidence}/download-small.html`, buildPieceDownload(base));
  await writeFile(`${evidence}/download-engine.html`, buildPieceDownload({ ...base, instrumentAssets: await portableAssets() }));
  const width = page.viewportSize()!.width;
  let fixture = piece('2d');
  await page.route('**/api/pieces/instrument-proof', route => route.fulfill({ json: { piece: fixture } }));
  await context.grantPermissions(['camera']);
  for (const form of ['regular', 'standalone', 'gallery', 'world'] as const) {
    fixture = piece(form === 'world' ? '3d' : '2d');
    const path = form === 'regular' ? '/piece/instrument-proof' : '/view/instrument-proof' + (form === 'standalone' ? '' : '?form=immersive');
    await page.goto(path);
    await page.getByRole('button', { name: 'Start camera' }).click();
    await expect(page.getByRole('button', { name: 'Stop camera' })).toBeVisible();
    await expect(page.frameLocator('iframe').first().locator('body')).toHaveAttribute('data-hand', /true|false/);
    await page.getByRole('button', { name: 'Piano', exact: true }).click();
    await page.getByRole('button', { name: 'C', exact: true }).first().click();
    await expect(page.frameLocator('iframe').first().locator('body')).toHaveAttribute('data-note', '60');
    await page.getByRole('button', { name: 'Theremin', exact: true }).click();
    await page.getByRole('button', { name: 'D', exact: true }).click();
    await page.getByRole('button', { name: 'Sound on' }).click();
    await expect(page.getByRole('button', { name: 'Sound off' })).toBeVisible();
    await page.getByRole('slider', { name: 'Volume' }).fill('0.3');
    await page.getByRole('button', { name: 'Sound off' }).click();
    await page.screenshot({ path: `${evidence}/${width}-${form}.png` });
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    await expect(page.locator('video')).toHaveCount(0);
  }
  fixture = piece('2d', false);
  const network: string[] = [];
  const record = (request: { url(): string }) => {
    const url = new URL(request.url()); url.search = ''; url.hash = ''; network.push(url.href);
  };
  page.on('request', record);
  await page.goto('/piece/instrument-proof');
  await expect(page.getByText('Instrument proof', { exact: true }).first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(network.filter(url => url.includes('/vendor/instruments/'))).toEqual([]);
  await writeFile(`${evidence}/${width}-no-binding-network.json`, JSON.stringify(network, null, 2));
  page.off('request', record);
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Denied', 'NotAllowedError'); };
  });
  fixture = piece('2d');
  await page.goto('/piece/instrument-proof');
  await page.getByRole('button', { name: 'Start camera' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Camera unavailable' })).toBeVisible();
  await page.getByRole('button', { name: 'Piano', exact: true }).click();
  await page.getByRole('button', { name: 'C', exact: true }).first().click();
  await page.keyboard.press('s');
  await context.setOffline(true);
  for (const form of ['small', 'engine']) {
    await page.goto(`file://${evidence}/download-${form}.html`);
    if (form === 'engine') {
      await page.getByRole('button', { name: 'Start camera' }).click();
      // The refusal override applies to this page too.
      await expect(page.getByRole('status').filter({ hasText: 'Camera unavailable' })).toBeVisible();
      await page.getByRole('button', { name: 'Piano', exact: true }).click();
      await page.getByRole('button', { name: 'C', exact: true }).first().click();
    } else await expect(page.getByRole('button', { name: 'Piano', exact: true })).toHaveCount(0);
  }
  const offline = await context.newPage();
  await offline.goto(`file://${evidence}/download-engine.html`);
  await offline.getByRole('button', { name: 'Start camera' }).click();
  await expect(offline.getByRole('button', { name: 'Stop camera' })).toBeVisible();
  await offline.frameLocator('iframe').locator('body').evaluate(body => {
    window.addEventListener('message', e => { if (e.data?.type === 'augmentrart:hand') body.dataset.tracked = 'yes'; });
  });
  await expect(offline.frameLocator('iframe').locator('body')).toHaveAttribute('data-tracked', 'yes');
  await offline.getByRole('button', { name: 'Piano', exact: true }).click();
  await offline.getByRole('button', { name: 'C', exact: true }).first().click();
  await offline.getByRole('button', { name: 'Stop', exact: true }).click();
  await offline.close();
  await context.setOffline(false);
});
