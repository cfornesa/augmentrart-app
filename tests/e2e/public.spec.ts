import { expect, test } from '@playwright/test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { seedPieces } from '../../src/server/db/seedData';
import express from 'express';
import { createServer } from 'vite';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { resolve as resolvePath } from 'node:path';

async function openSiteMenu(page: import('@playwright/test').Page) {
  if (await page.getByRole('button', { name: 'Menu' }).isVisible()) {
    await page.getByRole('button', { name: 'Menu' }).click();
  }
}

async function dismissSiteMenu(page: import('@playwright/test').Page) {
  if (await page.getByRole('button', { name: 'Menu' }).isVisible()) {
    await page.keyboard.press('Escape');
  }
}

const publicPlanets = seedPieces.filter((piece) => piece.status === 'active').map((piece) => piece.title);

async function walkLinkSpacing(page: import('@playwright/test').Page, state: 'signed-out' | 'signed-in') {
  for (const route of ['/piece/tidal-orbit', '/artist/mira-sol']) {
    await page.goto(route);
    await expect(page.locator('.chrome-header')).toBeVisible();
    if (await page.getByRole('button', { name: 'Menu' }).isVisible()) {
      await expect(page.getByRole('navigation', { name: 'Site' })).toBeHidden();
    }
    const back = page.getByRole('link', { name: /Back to the universe/ });
    await expect(back).toBeVisible();
    const header = await page.locator('.chrome-header').boundingBox();
    const link = await back.boundingBox();
    expect(link!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
    await openSiteMenu(page);
    await expect(page.getByRole('navigation', { name: 'Site' }).getByRole('link', {
      name: state === 'signed-in' ? 'Account' : 'Sign in',
    })).toBeVisible();
    if (await page.getByRole('button', { name: 'Menu' }).isVisible()) {
      await dismissSiteMenu(page);
      await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
    }
  }
}

test.describe('link spacing signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('piece and artist links clear the header', async ({ page }) => {
    await walkLinkSpacing(page, 'signed-out');
  });
});

test.describe('link spacing signed in', () => {
  test.use({ storageState: async ({}, use, info) => {
    await use(path.join(os.tmpdir(), `augmentrart-app-e2e-auth-state-${info.project.name}.json`));
  } });
  test('piece and artist links clear the header', async ({ page }) => {
    await walkLinkSpacing(page, 'signed-in');
  });
});

async function findPiece(page: import('@playwright/test').Page, title: string) {
  const link = page.getByRole('link', { name: new RegExp(title) }).first();
  const loaded = page.locator('section[aria-label="Public art pieces"][aria-busy="false"]');
  const more = page.getByRole('button', { name: 'More worlds' });
  await expect(loaded).toBeVisible();
  while (await link.count() === 0 && await more.count() > 0) {
    await more.click();
    await expect(loaded).toBeVisible();
  }
  await expect(link).toBeVisible();
  return link;
}

async function expectNoSidewaysScroll(page: import('@playwright/test').Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test('a signed-out visitor can explore the universe, piece, and artist', async ({ page }) => {
  await page.goto('/');
  await openSiteMenu(page);
  await expect(page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: /Artists|Feed/ })).toHaveText(['Artists', 'Feed']);
  await dismissSiteMenu(page);
  await expect(page.getByRole('heading', { name: 'AugmentrART' })).toBeVisible();
  for (const title of publicPlanets) await findPiece(page, title);
  await expect(page.getByRole('navigation', { name: 'Gallery view' }).getByRole('link', { name: 'Universe' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Gallery view' }).getByRole('link', { name: 'Grid' })).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.getByRole('navigation', { name: 'Gallery view' }).getByRole('link', { name: 'Grid' }).click();
  for (const title of publicPlanets) await findPiece(page, title);
  await expectNoSidewaysScroll(page);

  await (await findPiece(page, 'Tidal Orbit')).click();
  await expect(page.locator('iframe[title="Tidal Orbit"]')).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.getByRole('link', { name: 'Mira Sol' }).click();
  await expect(page.getByRole('heading', { name: 'Mira Sol' })).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.goBack();
  await expect(page.locator('iframe[title="Tidal Orbit"]')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'AugmentrART' })).toBeVisible();

  await page.goto('/piece/not-a-real-piece');
  await expect(page.getByText('We could not find that.')).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test('the Artists directory is public, empty by default, and fits phone and desktop widths', async ({ page }) => {
  await page.goto('/artists');
  await openSiteMenu(page);
  await expect(page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: /Artists|Feed/ })).toHaveText(['Artists', 'Feed']);
  await dismissSiteMenu(page);
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/artists');
    await expect(page.getByRole('heading', { name: 'Artists' })).toBeVisible();
    await expect(page.getByText('Artists who chose to be listed.')).toBeVisible();
    await expect(page.getByText('No artists have chosen to be listed yet.')).toBeVisible();
    await expectNoSidewaysScroll(page);
    await openSiteMenu(page);
    for (const name of ['Artists', 'Feed']) {
      const linkHeight = await page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name }).evaluate((element) => element.getBoundingClientRect().height);
      expect(linkHeight).toBeGreaterThanOrEqual(44);
    }
  }

  let listed = true;
  await page.route('**/api/directory', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({ artists: listed ? [{ slug: 'mira-sol', name: 'Mira Sol', bio: 'Small worlds shaped by light and quiet motion.' }] : [] }),
  }));
  await page.goto('/artists');
  await expect(page.getByRole('heading', { name: 'Mira Sol' })).toBeVisible();
  await page.getByRole('link', { name: 'Visit Mira Sol' }).click();
  await expect(page).toHaveURL(/\/artist\/mira-sol$/);
  await expect(page.getByRole('heading', { name: 'Mira Sol' })).toBeVisible();
  listed = false;
  await page.goto('/artists');
  await expect(page.getByText('No artists have chosen to be listed yet.')).toBeVisible();
});

test('the Artists page and corner link are available at phone and desktop widths', async ({ page }) => {
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/');
    await openSiteMenu(page);
    const corner = page.getByRole('navigation', { name: 'Site' });
    await expect(corner.getByRole('link', { name: 'Artists' })).toBeVisible();
    await corner.getByRole('link', { name: 'Artists' }).click();
    await expect(page).toHaveURL(/\/artists$/);
    await expect(page.getByRole('heading', { name: 'Artists' })).toBeVisible();
    await openSiteMenu(page);
    await expect(page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: 'Artists' })).toBeVisible();
    await expectNoSidewaysScroll(page);
  }
});

test('artist paging works at phone and desktop widths', async ({ page }) => {
  const pieces = Array.from({ length: 25 }, (_, i) => ({
    slug: 'walk-piece-' + i, title: 'Walk piece ' + i, description: '',
    artist: { slug: 'walk-artist', name: 'Walk Artist' }, updatedAt: '2026-01-01T00:00:00Z',
  }));
  await page.route('**/api/artists/walk-artist?*', async route => {
    const offset = Number(new URL(route.request().url()).searchParams.get('offset'));
    await route.fulfill({ json: { artist: { slug: 'walk-artist', name: 'Walk Artist', bio: '' },
      pieces: pieces.slice(offset, offset + 24), hasMore: offset + 24 < pieces.length } });
  });
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/artist/walk-artist');
    await expect(page.getByRole('heading', { name: 'Walk Artist' })).toBeVisible();
    await page.getByRole('button', { name: 'More' }).click();
    await expect(page.getByRole('link', { name: /Walk piece / })).toHaveCount(25);
    await expect(page.getByRole('button', { name: 'More' })).toHaveCount(0);
    await expectNoSidewaysScroll(page);
  }
});

test('model script requests occur only when the piece includes a model', async ({ page }) => {
  await page.goto('/');
  let requests = 0;
  page.on('request', request => { if (request.url().includes('/vendor/model-viewer.min.js')) requests++; });
  await page.evaluate(() => {
    const frame = document.createElement('iframe');
    frame.srcdoc = '<p>Picture only</p>';
    document.body.append(frame);
  });
  await expect(page.frameLocator('iframe').getByText('Picture only')).toBeVisible();
  expect(requests).toBe(0);
  const response = page.waitForResponse(r => r.url().includes('/vendor/model-viewer.min.js'));
  await page.evaluate(() => {
    const frame = document.createElement('iframe');
    frame.srcdoc = '<script src="/vendor/model-viewer.min.js"></script><model-viewer></model-viewer>';
    document.body.append(frame);
  });
  expect((await response).status()).toBe(200);
  expect(requests).toBe(1);
});

test('measure feed love requests during a local walk', async ({ page }) => {
  const calls: string[] = [];
  page.on('request', request => { if (/\/api\/(pieces|posts)\/[^/?]+(?:\/love)?(?:\?|$)/.test(request.url())) calls.push(request.url()); });
  const start = Date.now();
  await page.goto('/feed');
  await expect(page.locator('.feed__card').first()).toBeVisible();
  await expect.poll(() => page.locator('.feed__card').count()).toBeGreaterThan(0);
  await expect.poll(() => calls.length).toBe(await page.locator('.feed__card').count());
  console.log('Feed walk love requests:', calls.length, 'elapsed ms:', Date.now() - start);
});

test.describe('standalone viewer signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('parity, navigation, fullscreen and public visibility', async ({ page }, info) => {
    await page.goto('/piece/tidal-orbit');
    await expect(page.getByRole('link', { name: 'VR', exact: true })).toHaveAttribute('href', '/view/tidal-orbit?form=immersive');
    await page.getByRole('link', { name: 'VR', exact: true }).click();
    await expect(page).toHaveURL(/\/view\/tidal-orbit\?form=immersive$/);
    await expect(page.getByRole('navigation', { name: 'Site' })).toHaveCount(0);
    await expect(page.locator('iframe.piece-frame')).toHaveAttribute('sandbox', 'allow-scripts');
    await expect(page.getByRole('link', { name: /Sign in to love/ })).toBeVisible();
    const directory = path.join(os.tmpdir(), 'augmentrart-s8-06-evidence');
    await fs.mkdir(directory, { recursive: true });
    await page.screenshot({ path: path.join(directory, info.project.name + '-signed-out.png') });
    await page.getByRole('button', { name: 'Fullscreen', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Exit fullscreen' })).toBeVisible();
    await page.getByRole('button', { name: 'Exit fullscreen' }).click();
    await page.getByRole('button', { name: 'Take screenshot' }).click();
    await expect(page.getByText('No picture could be taken.')).toBeVisible({ timeout: 15000 });
    await page.getByRole('link', { name: 'Back to piece' }).click();
    await expect(page).toHaveURL(/\/piece\/tidal-orbit$/);
    const popup = page.waitForEvent('popup');
    await page.getByRole('link', { name: /Open on its own/ }).click();
    const standalone = await popup;
    await expect(standalone).toHaveURL(/\/view\/tidal-orbit$/);
    await standalone.close();
    await page.goto('/view/paper-comet');
    await expect(page.getByText('We could not find that.')).toBeVisible();
    const render = await page.request.get('/api/pieces/tidal-orbit/render');
    expect(render.ok()).toBeTruthy();
    expect(render.headers()['content-security-policy']).toContain('sandbox allow-scripts');
    await page.goto('/embed/tidal-orbit');
    await expect(page.locator('iframe.piece-frame')).toHaveAttribute('sandbox', 'allow-scripts');
  });
});

test.describe('standalone viewer owner', () => {
  test.use({ storageState: async ({}, use, info) => {
    await use(path.join(os.tmpdir(), 'augmentrart-app-e2e-auth-state-' + info.project.name + '.json'));
  } });
  test('owner controls and VR entry for flat and spatial pieces', async ({ page }, info) => {
    const req = page.waitForRequest(r => r.url().endsWith('/api/me') && Boolean(r.headers().authorization));
    await page.goto('/account');
    const headers = { Authorization: (await req).headers().authorization! };
    for (const templateId of ['blank', 'threejs']) {
      const created = await page.request.post('/api/workspace/pieces', { headers, data: { templateId } });
      expect(created.ok()).toBeTruthy();
      const { piece } = await created.json();
      const pub = await page.request.post('/api/publishing/pieces/' + piece.slug + '/status', { headers, data: { to: 'active' } });
      expect(pub.ok()).toBeTruthy();
      await page.goto('/piece/' + piece.slug);
      await page.getByRole('link', { name: 'VR', exact: true }).click();
      await expect(page).toHaveURL(new RegExp('/view/' + piece.slug + '\\?form=immersive$'));
      await expect(page.getByRole('button', { name: /Love/ })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Download' })).toBeVisible();
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Download' }).click();
      expect((await download).suggestedFilename()).toBe(piece.slug + '.html');
      await page.getByRole('button', { name: /^Love / }).click();
      await expect(page.getByRole('button', { name: /^Loved / })).toBeVisible();
      await expect(page.locator('iframe.piece-frame')).toHaveAttribute('sandbox', 'allow-scripts');
      const directory = path.join(os.tmpdir(), 'augmentrart-s8-06-evidence');
      await fs.mkdir(directory, { recursive: true });
      await page.screenshot({ path: path.join(directory, info.project.name + '-' + templateId + '-owner.png') });
      await page.getByRole('button', { name: 'Fullscreen', exact: true }).click();
      await page.getByRole('button', { name: 'Exit fullscreen' }).click();
      await page.getByRole('link', { name: 'Back to piece' }).click();
    }
  });
});

import { pathToFileURL } from 'node:url';
import { buildPieceDocument } from '../../src/core/pieceDocument.js';
import { inlinePieceMedia } from '../../src/core/pieceDownload.js';
import { writeSetting } from '../../src/core/pieceRegistry.js';
import { insertModel, insertPicture } from '../../src/core/pieceInsert.js';
import { cubeGlbBytes } from '../fixtures/uploadBytes.js';

test.describe('portable download owner', () => {
  test.use({ storageState: async ({}, use, info) => {
    await use(path.join(os.tmpdir(), 'augmentrart-app-e2e-auth-state-' + info.project.name + '.json'));
  } });
test('portable downloads: regular, standalone, gallery, world, picture, model, library and permissions', async ({ page, browser }, info) => {
  test.setTimeout(180_000);
  const evidence = path.join(os.tmpdir(), 'augmentrart-s8-08-evidence');
  await fs.mkdir(evidence, { recursive: true });
  const pending = page.waitForRequest(r => r.url().endsWith('/api/me') && Boolean(r.headers().authorization));
  await page.goto('/account');
  const headers = { Authorization: (await pending).headers().authorization! };
  const signedOut = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  expect((await signedOut.request.get(new URL('/api/download/pieces/missing', page.url()).href)).status()).toBe(401);
  await signedOut.close();

  const picture = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aXcAAAAASUVORK5CYII=', 'base64');
  const model = cubeGlbBytes();
  async function upload(role: 'image' | 'model', bytes: Buffer) {
    const result = await page.request.post('/api/uploads?role=' + role + '&name=walk.' + (role === 'image' ? 'png' : 'glb'), {
      headers: { ...headers, 'Content-Type': 'application/octet-stream' }, data: bytes,
    });
    expect(result.status()).toBe(201);
    return (await result.json()).file.id as string;
  }
  const pictureId = await upload('image', picture);
  const modelId = await upload('model', model);
  const base = { htmlCode: '<canvas width="300" height="200"></canvas>', cssCode: '',
    generatedCode: "const ctx=document.querySelector('canvas').getContext('2d');ctx.fillStyle='orange';ctx.fillRect(0,0,300,200);" };
  const pictured = insertPicture({ ...base, htmlCode: writeSetting(base.htmlCode, '2d', 'piece-kind') }, { id: pictureId, name: 'picture' });
  const modeled = insertModel({ ...base, htmlCode: writeSetting(base.htmlCode, '3d', 'piece-kind') }, { id: modelId, name: 'model' });
  type Code = typeof base;
  async function create(code?: Code, templateId = 'blank') {
    const created = await page.request.post('/api/workspace/pieces', { headers, data: { templateId } });
    expect(created.ok()).toBeTruthy();
    const slug = (await created.json()).piece.slug as string;
    const editor = '/api/editor/pieces/' + slug;
    const initial = await (await page.request.get(editor, { headers })).json();
    let version = initial.version as Code;
    if (code) {
      const saved = await page.request.post(editor + '/versions', { headers, data: { baseVersionId: initial.version.id, ...code } });
      expect(saved.ok()).toBeTruthy();
      version = (await saved.json()).version;
    }
    return { slug, editor, version, title: initial.piece.title as string };
  }
  async function publish(slug: string) {
    expect((await page.request.post('/api/publishing/pieces/' + slug + '/status', { headers, data: { to: 'active' } })).ok()).toBeTruthy();
  }
  const flat = await create(pictured);
  await page.goto('/workspace/piece/' + flat.slug);
  await expect(page.getByLabel('Allow downloads')).toHaveCount(0);
  expect((await page.request.get('/api/download/pieces/' + flat.slug, { headers })).status()).toBe(403);
  await publish(flat.slug);
  const world = await create(modeled);
  await publish(world.slug);
  const starter = await create(undefined, 'threejs');
  await publish(starter.slug);
  const script = await fs.readFile(new URL('../../node_modules/@google/model-viewer/dist/model-viewer-umd.min.js', import.meta.url), 'utf8');
  const media = new Map([
    [pictureId, { contentType: 'image/png', base64: picture.toString('base64') }],
    [modelId, { contentType: 'model/gltf-binary', base64: model.toString('base64') }],
  ]);
  for (const [name, piece, url] of [
    ['regular-picture', flat, '/piece/'],
    ['standalone-picture', flat, '/view/'],
    ['gallery-2d', flat, '/view/'],
    ['world-3d-model', world, '/view/'],
  ] as const) {
    await page.goto(url + piece.slug + (name.includes('gallery') || name.includes('world') ? '?form=immersive' : ''));
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download', exact: true }).click();
    const download = await downloadPromise;
    const file = path.join(evidence, info.project.name + '-' + name + '.html');
    await download.saveAs(file);
    const before = buildPieceDocument({ title: piece.title, version: inlinePieceMedia(piece.version, media, script) });
    console.log('S8-08 sizes', info.project.name, name, Buffer.byteLength(before), (await fs.stat(file)).size);
    await page.context().setOffline(true);
    try {
      const disk = await page.context().newPage();
      try {
        await disk.goto(pathToFileURL(file).href);
        const frame = disk.frameLocator('#piece');
        await expect(frame.locator('canvas').first()).toBeVisible();
        if (name.includes('picture') || name.includes('gallery')) await expect(frame.locator('img')).toBeVisible();
        if (name.includes('model')) await expect(frame.locator('model-viewer')).toBeAttached();
        await expect(disk.getByText(/no Love or immersive room/)).toBeVisible();
        await expect(disk.getByRole('link', { name: 'Visit the piece page on AugmentrART' })).toHaveAttribute('href', new RegExp('/piece/' + piece.slug + '$'));
        await expect(disk.getByRole('button', { name: 'Download' })).toHaveCount(0);
        await disk.getByRole('button', { name: 'Fullscreen' }).click();
        await disk.getByRole('button', { name: 'Exit fullscreen' }).click();
        if (name.includes('gallery') || name.includes('world')) await disk.getByRole('button', { name: 'Reset view' }).click();
        const capture = disk.waitForEvent('download');
        await disk.getByRole('button', { name: 'Take screenshot' }).click();
        expect((await capture).suggestedFilename()).toBe('piece.png');
        await disk.screenshot({ path: path.join(evidence, info.project.name + '-' + name + '.png') });
      } finally { await disk.close(); }
    } finally { await page.context().setOffline(false); }
  }
  const library = await page.request.get('/api/download/pieces/' + starter.slug, { headers });
  const { unzipSync, strFromU8 } = await import('fflate');
  const libraryFiles = unzipSync(await library.body());
  expect(strFromU8(libraryFiles[starter.slug + '.html']!)).toContain('https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.min.js');
  await page.goto('/workspace/piece/' + flat.slug);
  await expect(page.getByLabel('Allow downloads')).toHaveValue('on');
  const current = await (await page.request.get(flat.editor, { headers })).json();
  const disabled = await page.request.post(flat.editor + '/versions', { headers, data: {
    baseVersionId: current.version.id, ...pictured, htmlCode: writeSetting(pictured.htmlCode, 'off', 'download'),
  } });
  expect(disabled.ok()).toBeTruthy();
  expect((await page.request.get('/api/download/pieces/' + flat.slug, { headers })).status()).toBe(403);
  await page.goto('/piece/' + flat.slug);
  await expect(page.getByRole('link', { name: /Open on its own/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download' })).toHaveCount(0);
});
});

test('S9-02 room walks, overlays, camera and image view', async ({ page }, info) => {
  const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
  const pieces = Array.from({ length: 7 }, (_, i) => ({
    slug: 'room-' + i, title: 'Room ' + i, description: '', artist: { slug: 'artist', name: 'Artist' }, thumbnailUrl: pixel
  }));
  await page.route(/\/api\/pieces\?/, route => route.fulfill({ json: { pieces, total: pieces.length, limit: 100, offset: 0 } }));
  await page.route(/\/api\/pieces\/room-\d+$/, route => {
    const slug = new URL(route.request().url()).pathname.split('/').pop()!;
    const n = Number(slug.split('-')[1]);
    const htmlCode = n === 5 ? '<script>throw new Error("broken")</script>' :
      n === 2 ? '<svg></svg>' : (n === 4 ? '<div id="augmentrart-settings" data-click-placement="exact" data-instrument="synth"></div>' : '') + '<button onclick="this.textContent=\'Pressed\'">Press</button>';
    return route.fulfill({ json: { piece: { ...pieces[n], version: { htmlCode, cssCode: '', generatedCode: '' } } } });
  });
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 480;
      const context = canvas.getContext('2d')!; context.fillRect(0, 0, 640, 480);
      return canvas.captureStream(10);
    };
  });
  await page.goto('/');
  await page.getByRole('link', { name: 'Collection room' }).click();
  const wall = page.locator('.room-scene');
  await expect(wall).toBeVisible();
  const budget = info.project.name === 'phone' ? 1 : 3;
  await expect(wall.locator('iframe')).toHaveCount(budget);
  for (const frame of await wall.locator('iframe').all()) await expect(frame).toHaveAttribute('sandbox', 'allow-scripts');
  const world = wall.locator('.room-world');
  const before = await world.getAttribute('style');
  await wall.focus();
  for (let i = 0; i < 55; i++) await page.keyboard.press('ArrowRight');
  expect(await world.getAttribute('style')).not.toBe(before);
  expect(await wall.locator('iframe').count()).toBeLessThanOrEqual(budget);
  await wall.getByRole('button', { name: 'Piece controls' }).click();
  await wall.getByRole('switch', { name: 'Mute' }).check();
  await wall.getByRole('button', { name: 'Piece controls' }).click();
  await wall.getByRole('button', { name: 'View slideshow' }).click();
  const overlay = page.getByRole('dialog', { name: 'Artwork full view' });
  await expect(overlay).toBeVisible();
  await expect(overlay.getByRole('button', { name: 'Unmute' })).toBeVisible();
  await overlay.getByRole('button', { name: 'Unmute' }).click();
  await expect(overlay.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts');
  await overlay.getByRole('button', { name: 'Next' }).click();
  await overlay.getByRole('button', { name: 'Previous' }).click();
  // Visit each piece, including the read-only SVG and the deliberately broken piece.
  for (let i = 0; i < pieces.length; i++) {
    const title = await overlay.locator('strong').textContent();
    if (title === 'Room 5') {
      await expect(overlay.getByText('This piece could not run.')).toBeVisible();
    } else if (title === 'Room 2') {
      await expect(overlay.locator('iframe')).toHaveCSS('pointer-events', 'none');
    } else {
      await overlay.frameLocator('iframe').getByRole('button', { name: 'Press' }).click();
      await expect(overlay.frameLocator('iframe').getByRole('button', { name: 'Pressed' })).toBeVisible();
    }
    if (title === 'Room 4') {
      await overlay.getByRole('button', { name: 'Mute' }).click();
      await overlay.getByRole('slider', { name: 'Volume' }).fill('0.25');
      await overlay.getByRole('button', { name: 'Sound engine off' }).click();
    }
    await overlay.getByRole('button', { name: 'Next' }).click();
  }
  await overlay.getByRole('button', { name: 'Close' }).click();
  await expect(wall.locator('iframe').first()).toBeAttached();
  await wall.focus();
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight');
  await expect(wall.getByText('This piece could not run.').first()).toBeVisible();
  await wall.getByRole('button', { name: 'Piece controls' }).click();
  await page.getByRole('button', { name: 'Start camera' }).click();
  await expect(page.locator('.room-camera-wall video')).toBeAttached();
  await page.getByLabel('Camera opacity').fill('35');
  await expect(page.locator('.room-camera-wall video')).toHaveCSS('opacity', '0.35');
  await page.getByRole('button', { name: 'Stop camera' }).click();
  await page.getByRole('link', { name: 'View focused image' }).click();
  await expect(page.locator('.image-room__art img')).toBeVisible();
  await page.locator('.image-room__scene').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.image-room__walls')).toHaveAttribute('style', /rotateY\(5deg\)/);
  await page.getByRole('button', { name: 'Embed code' }).click();
  await expect(page.getByLabel('Embed this image view')).toHaveValue(/\/room\/image\/room-/);
  await page.getByRole('button', { name: 'Fullscreen' }).click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
});

test('artist wall follows position, shares the overlay and isolates failed pieces', async ({ page }, info) => {
  const artist = { slug: 'wall-test', name: 'Wall Artist', bio: '' };
  const pieces = ['One', 'Two', 'Broken', 'Four'].map(title => ({
    slug: title.toLowerCase(), title, description: '', artist, updatedAt: '', thumbnailUrl: null,
  }));
  await page.route('**/api/artists/wall-test?*', route => route.fulfill({ json: { artist, pieces, hasMore: false } }));
  await page.route('**/api/pieces/*', route => {
    const slug = new URL(route.request().url()).pathname.split('/').pop();
    const piece = pieces.find(p => p.slug === slug);
    if (!piece) return route.fulfill({ status: 404 });
    return route.fulfill({ json: { piece: { ...piece, version: {
      htmlCode: slug === 'broken' ? '<script>throw new Error("test failure")</script>' : '<p>Artwork</p>',
      cssCode: '', generatedCode: '',
    } } } });
  });
  await page.goto('/artist/wall-test');
  await page.getByRole('link', { name: 'Artist gallery wall' }).click();
  const track = page.getByRole('region', { name: 'Artist gallery wall' });
  const budget = info.project.name === 'phone' ? 1 : 3;
  await expect(page.getByText(budget + ' live slots')).toBeVisible();
  await expect(track.locator('[data-live="true"]')).toHaveCount(budget);
  await track.focus();
  await page.keyboard.press('End');
  await expect(track.locator('[data-focused="true"]')).toContainText('Four');
  await expect(track.locator('iframe')).toHaveCount(budget === 1 ? 1 : 2);
  await page.getByRole('button', { name: 'Open Four' }).click();
  const dialog = page.getByRole('dialog', { name: 'Artwork full view' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Previous' }).click();
  await expect(dialog.getByRole('alert')).toContainText('This piece could not run');
  await dialog.getByRole('button', { name: 'Next' }).click();
  await expect(dialog.getByText('Four')).toBeVisible();
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Open Four' })).toBeFocused();
  await page.getByRole('link', { name: 'Back to artist' }).click();
  await page.getByRole('link', { name: 'Artist room' }).click();
  await expect(page.getByLabel('Collection room. Drag to look or use arrow keys to walk.')).toBeVisible();
});

test('artist wall shows only the published artist set', async ({ page }, info) => {
  await page.goto('/artist/mira-sol');
  await page.getByRole('link', { name: 'Artist gallery wall' }).click();
  const track = page.getByRole('region', { name: 'Artist gallery wall' });
  await expect(track.getByRole('button', { name: /^Open / })).toHaveCount(3);
  for (const title of ['Tidal Orbit', 'Soft Signal', 'Glass Garden']) {
    await expect(track.getByRole('button', { name: 'Open ' + title })).toHaveCount(1);
  }
  await expect(track.getByRole('button', { name: /Paper Comet/ })).toHaveCount(0);
  await expect(track.locator('[data-live="true"]')).toHaveCount(info.project.name === 'phone' ? 1 : 3);
});

test('S9-04 sonic controls share camera and release microphone', async ({ page }) => {
  const fixture = { slug: 'sonic-proof', title: 'Sonic proof', description: '',
    artist: { slug: 'proof', name: 'Proof' }, version: {
      htmlCode: '<div id="augmentrart-settings" data-instrument="synth" data-effects="bitcrusher,flanger,ringmodulator" data-mic="on" data-camera-overlay="on" data-hand-motion="on"></div><p>Sonic proof</p>',
      cssCode: '', generatedCode: ''
    } };
  await page.route('**/api/pieces/sonic-proof', route => route.fulfill({ json: { piece: fixture } }));
  const engines: string[] = [];
  page.on('request', request => { if (request.url().includes('/vendor/instruments/engine.js')) engines.push(request.url()); });
  await page.addInitScript(() => {
    const state = window as unknown as { streams: MediaStream[]; refuse: boolean; requests: string[]; audioContext?: AudioContext };
    state.streams = []; state.requests = []; state.refuse = false;
    navigator.mediaDevices.getUserMedia = async constraints => {
      const kind = constraints?.audio ? 'audio' : 'video';
      state.requests.push(kind);
      if (state.refuse && kind === 'audio') throw new DOMException('Denied', 'NotAllowedError');
      let stream: MediaStream;
      if (kind === 'audio') {
        const context = state.audioContext ??= new AudioContext();
        const oscillator = context.createOscillator();
        const destination = context.createMediaStreamDestination();
        oscillator.connect(destination); oscillator.start(); stream = destination.stream;
      } else {
        const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 480;
        canvas.getContext('2d')!.fillRect(0, 0, 640, 480); stream = canvas.captureStream(15);
      }
      state.streams.push(stream); return stream;
    };
  });
  await page.goto('/piece/sonic-proof');
  await expect(page.getByRole('button', { name: 'Start microphone' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { requests: string[] }).requests)).toEqual([]);
  await page.getByRole('button', { name: 'Piano' }).click();
  await page.getByRole('button', { name: 'C', exact: true }).first().click();
  await page.getByRole('button', { name: 'Theremin' }).click();
  await page.getByRole('button', { name: 'Start camera' }).click();
  await expect(page.getByRole('button', { name: 'Stop camera' })).toBeVisible();
  await page.getByRole('button', { name: 'Start microphone' }).click();
  await expect(page.getByText('Microphone is muted to prevent feedback.', { exact: false })).toBeVisible();
  const state = () => page.evaluate(() => {
    const s = window as unknown as { requests: string[]; streams: MediaStream[] };
    return { requests: s.requests, tracks: s.streams.map(stream => stream.getTracks().map(t => t.readyState)) };
  });
  expect((await state()).requests).toEqual(['video', 'audio']);
  await page.getByRole('button', { name: 'Unmute microphone' }).click();
  await page.getByRole('button', { name: 'Stop microphone' }).click();
  expect((await state()).tracks[1]).toEqual(['ended']);
  await page.evaluate(() => { (window as unknown as { refuse: boolean }).refuse = true; });
  await page.getByRole('button', { name: 'Start microphone' }).click();
  await expect(page.getByText('Microphone unavailable.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Stop camera' }).click();
  expect((await state()).tracks[0]).toEqual(['ended']);
  expect(engines).toHaveLength(1);
  await page.route('**/api/pieces/no-sonic-proof', route => route.fulfill({ json: { piece: {
    ...fixture, slug: 'no-sonic-proof', version: { ...fixture.version, htmlCode: '<p>No binding</p>' }
  } } }));
  engines.length = 0;
  await page.goto('/piece/no-sonic-proof');
  await expect(page.frameLocator('iframe').getByText('No binding')).toBeVisible();
  expect(engines).toHaveLength(0);
});

test('exhibit controls follow declarations and share the room camera', async ({ page }) => {
  const cases = [
    ['all', ''], ['hidden', 'data-exhibit-piano="hide"'], ['none', ''],
    ['p5', ''], ['svg', ''], ['broken', '']
  ] as const;
  const pieces = cases.map(([slug]) => ({
    slug, title: slug, description: '', artist: { slug: 'artist', name: 'Artist' },
    updatedAt: '2026-01-01', thumbnailUrl: null
  }));
  await page.addInitScript(() => {
    const state = window as unknown as { cameraOpens: number };
    state.cameraOpens = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      state.cameraOpens++;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 16;
      const ctx = canvas.getContext('2d')!;
      ctx.fillRect(0, 0, 16, 16);
      return canvas.captureStream(10);
    };
  });
  await page.route('**/api/pieces?*', route => route.fulfill({ json: { pieces, total: pieces.length, limit: 100, offset: 0 } }));
  await page.route('**/api/pieces/*', route => {
    const slug = new URL(route.request().url()).pathname.split('/').pop();
    const piece = pieces.find(p => p.slug === slug)!;
    const flags = cases.find(c => c[0] === slug)?.[1] ?? '';
    const settings = slug === 'none' ? '' : `<div id="augmentrart-settings" data-camera-overlay="on" data-instrument="synth" data-hand-motion="on" ${flags}></div>`;
    const code = slug === 'p5' ? '<script>function setup(){}</script>' : slug === 'svg' ? '<svg></svg>' : slug === 'broken' ? '<script>throw Error("broken")</script>' : '';
    return route.fulfill({ json: { piece: { ...piece, version: { htmlCode: settings + code, cssCode: '', generatedCode: '' } } } });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/room');
  await page.getByRole('button', { name: 'Piece controls' }).click();
  await page.getByRole('button', { name: 'Start camera' }).click();
  await expect(page.getByRole('button', { name: 'Stop camera' })).toBeVisible();
  await page.getByRole('button', { name: 'Piece controls' }).click();
  for (const [slug] of cases) {
    const slot = page.getByRole('button', { name: 'Open ' + slug, exact: true });
    const dialog = page.getByRole('dialog', { name: 'Artwork full view' });
    // The first click moves to an unfocused slot. Opening requires focus.
    await slot.dispatchEvent('click');
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    if (!(await dialog.isVisible())) await slot.dispatchEvent('click');
    await expect(dialog).toBeVisible();
    if (slug === 'broken') {
      await expect(dialog.getByRole('alert')).toContainText('This piece could not run');
    } else if (slug === 'none') {
      await expect(dialog.getByRole('button', { name: 'Piano', exact: true })).toHaveCount(0);
      await expect(dialog.getByRole('button', { name: 'Theremin', exact: true })).toHaveCount(0);
      await expect(dialog.getByRole('button', { name: 'Start camera' })).toHaveCount(0);
    } else {
      await expect(dialog.getByRole('button', { name: 'Theremin', exact: true })).toBeVisible();
      await expect(dialog.getByRole('button', { name: 'Piano', exact: true })).toHaveCount(slug === 'hidden' ? 0 : 1);
      await expect(dialog.getByRole('button', { name: 'Start hand navigation' })).toHaveCount(slug === 'p5' || slug === 'svg' ? 0 : 1);
      await dialog.getByRole('button', { name: 'Start camera' }).click();
      await expect(dialog.getByRole('button', { name: 'Stop camera' })).toBeVisible();
      expect(await page.evaluate(() => (window as unknown as { cameraOpens: number }).cameraOpens)).toBe(1);
    }
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  }
  await expect(page.getByRole('heading', { name: 'Collection room' })).toBeVisible();
});

async function walkRoomMicrophone(page: import('@playwright/test').Page) {
  test.setTimeout(120_000);
  const artist = { slug: 'artist', name: 'Artist', bio: '' };
  const pieces = ['voice', 'plain'].map(slug => ({
    slug, title: slug, description: '', artist, thumbnailUrl: '/image-placeholder.png'
  }));
  await page.addInitScript(() => {
    const state = window as unknown as {
      tracks: MediaStreamTrack[]; failure: string; pending: boolean;
      grant?: () => void; analysers: AnalyserNode[]; outputs: AnalyserNode[];
    };
    state.tracks = []; state.failure = ''; state.pending = false; state.analysers = []; state.outputs = [];
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function(this: AudioNode, destination: AudioNode | AudioParam, ...args: number[]) {
      if (destination === this.context.destination) {
        const analyser = this.context.createAnalyser();
        Reflect.apply(connect, this, [analyser]); state.outputs.push(analyser);
      }
      return Reflect.apply(connect, this, [destination, ...args]);
    } as typeof connect;
    const query = navigator.permissions.query.bind(navigator.permissions);
    navigator.permissions.query = async descriptor => descriptor.name === 'microphone' && state.failure === 'NotAllowedError'
      ? { state: 'denied' } as PermissionStatus : query(descriptor);
    const source = AudioContext.prototype.createMediaStreamSource;
    AudioContext.prototype.createMediaStreamSource = function(stream) {
      const node = source.call(this, stream);
      const analyser = this.createAnalyser();
      node.connect(analyser); state.analysers.push(analyser);
      return node;
    };
    navigator.mediaDevices.getUserMedia = async () => {
      if (state.failure) throw new DOMException('Test refusal', state.failure);
      if (state.pending) await new Promise<void>(resolve => { state.grant = resolve; });
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const destination = context.createMediaStreamDestination();
      oscillator.connect(destination); oscillator.start();
      void context.resume();
      const stream = destination.stream;
      const track = stream.getAudioTracks()[0]!;
      track.addEventListener('ended', () => { oscillator.stop(); void context.close(); }, { once: true });
      const stop = track.stop.bind(track);
      track.stop = () => { stop(); oscillator.stop(); void context.close(); };
      state.tracks.push(track);
      return stream;
    };
  });
  await page.route('**/api/pieces?*', route => route.fulfill({ json: { pieces, total: 2, limit: 100, offset: 0 } }));
  await page.route('**/api/artists/artist?*', route => route.fulfill({ json: { artist, pieces, hasMore: false } }));
  await page.route('**/api/pieces/*', route => {
    const slug = new URL(route.request().url()).pathname.split('/').pop();
    const piece = pieces.find(p => p.slug === slug)!;
    const htmlCode = slug === 'voice' ? '<div id="augmentrart-settings" data-mic="on" data-effects="flanger"></div>' : '';
    return route.fulfill({ json: { piece: { ...piece, version: { htmlCode, cssCode: '', generatedCode: '' } } } });
  });
  const state = () => page.evaluate(() => (window as unknown as {
    tracks: MediaStreamTrack[]; failure: string; pending: boolean; grant?: () => void;
  }).tracks.map(track => track.readyState));
  async function legible(surface: import('@playwright/test').Locator) {
    const control = surface.locator('.room-microphone');
    const button = control.getByRole('button', { name: 'Start microphone' });
    await button.scrollIntoViewIfNeeded();
    await expect(button).toBeInViewport({ ratio: .99 });
    await expectNoSidewaysScroll(page);
  }
  async function legibleMessage(surface: import('@playwright/test').Locator) {
    const message = surface.locator('.room-microphone').getByRole('status');
    await message.scrollIntoViewIfNeeded();
    await expect(message).toBeVisible();
    const box = await message.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThan(0);
    await expect(message).toBeInViewport({ ratio: .99 });
    await expectNoSidewaysScroll(page);
  }
  async function exercise(surface: import('@playwright/test').Locator) {
    const start = surface.getByRole('button', { name: 'Start microphone' });
    await legible(surface);
    if (await surface.locator('.scheme-settings').count()) {
      await surface.getByRole('switch', { name: 'Sound engine' }).check();
    } else {
      await surface.getByRole('button', { name: 'Sound engine off' }).click();
    }
    for (const [failure, message] of [
      ['NotAllowedError', 'Microphone permission was denied. Check your browser permissions.'],
      ['NotFoundError', 'No microphone was found.']
    ] as const) {
      await page.evaluate(value => { (window as unknown as { failure: string }).failure = value; }, failure);
      await start.click();
      await expect(surface.getByRole('status').filter({ hasText: message })).toBeVisible();
      await legibleMessage(surface);
      await expect(start).toBeEnabled();
    }
    await page.evaluate(() => { const s = window as unknown as { failure: string; pending: boolean }; s.failure = ''; s.pending = true; });
    await start.click();
    await expect(surface.getByText('Waiting for microphone permission.')).toBeVisible();
    await surface.getByRole('button', { name: 'Cancel microphone' }).click();
    await page.evaluate(() => {
      const s = window as unknown as { pending: boolean; grant?: () => void };
      s.pending = false; s.grant?.();
    });
    await expect.poll(async () => (await state()).at(-1)).toBe('ended');
    await start.click();
    await expect(surface.getByRole('button', { name: 'Stop microphone' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => {
      const a = (window as unknown as { analysers: AnalyserNode[] }).analysers.at(-1);
      if (!a) return 0;
      const samples = new Float32Array(a.fftSize);
      a.getFloatTimeDomainData(samples);
      return Math.max(...samples.map(Math.abs));
    })).toBeGreaterThan(0.01);
    await surface.getByRole('button', { name: 'Unmute microphone' }).click();
    await expect.poll(() => page.evaluate(() => {
      const outputs = (window as unknown as { outputs: AnalyserNode[] }).outputs;
      return Math.max(0, ...outputs.map(a => {
        const samples = new Float32Array(a.fftSize); a.getFloatTimeDomainData(samples);
        return Math.max(...samples.map(Math.abs));
      }));
    })).toBeGreaterThan(0.01);
    await surface.getByRole('button', { name: 'Mute microphone' }).click();
    await surface.getByRole('button', { name: 'Stop microphone' }).click();
    await expect.poll(async () => (await state()).at(-1)).toBe('ended');
    await start.click();
    await expect(surface.getByRole('button', { name: 'Stop microphone' })).toBeVisible();
    await page.evaluate(() => {
      const track = (window as unknown as { tracks: MediaStreamTrack[] }).tracks.at(-1)!;
      track.dispatchEvent(new Event('ended'));
    });
    await expect(surface.getByText('The microphone was disconnected or stopped.')).toBeVisible();
    await expect.poll(async () => (await state()).at(-1)).toBe('ended');
  }
  const dialog = page.getByRole('dialog', { name: 'Artwork full view' });
  await page.goto('/room');
  const scene = page.locator('.room-scene');
  await scene.getByRole('button', { name: 'Piece controls' }).click();
  await exercise(scene);
  await scene.getByRole('button', { name: 'Start microphone' }).click();
  await expect(scene.getByRole('button', { name: 'Stop microphone' })).toBeVisible();
  await page.getByRole('button', { name: 'Open voice' }).dispatchEvent('click');
  await expect(dialog).toBeVisible();
  await expect.poll(async () => (await state()).at(-1)).toBe('ended');
  await expect(scene.getByRole('button', { name: /microphone/i })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Start microphone' })).toHaveCount(1);
  await exercise(dialog);
  await dialog.getByRole('button', { name: 'Start microphone' }).click();
  await expect(dialog.getByRole('button', { name: 'Stop microphone' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Next' }).click();
  await expect(dialog.getByRole('button', { name: /microphone/i })).toHaveCount(0);
  await expect.poll(async () => (await state()).at(-1)).toBe('ended');
  await dialog.getByRole('button', { name: 'Previous' }).click();
  await dialog.getByRole('button', { name: 'Start microphone' }).click();
  await expect(dialog.getByRole('button', { name: 'Stop microphone' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect.poll(async () => (await state()).at(-1)).toBe('ended');
  await scene.getByRole('button', { name: 'Piece controls' }).click();
  await scene.getByRole('button', { name: 'Start microphone' }).click();
  await expect(scene.getByRole('button', { name: 'Stop microphone' })).toBeVisible();
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect.poll(async () => (await state()).at(-1)).toBe('ended');

  await page.goto('/artist/artist/wall');
  await page.getByRole('button', { name: 'Open voice' }).click();
  await exercise(dialog);
  await dialog.getByRole('button', { name: 'Start microphone' }).click();
  await expect(dialog.getByRole('button', { name: 'Stop microphone' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Next' }).click();
  await expect(dialog.getByRole('button', { name: /microphone/i })).toHaveCount(0);
  await expect.poll(async () => (await state()).at(-1)).toBe('ended');
  await dialog.getByRole('button', { name: 'Previous' }).click();
  await dialog.getByRole('button', { name: 'Start microphone' }).click();
  await expect(dialog.getByRole('button', { name: 'Stop microphone' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect.poll(async () => (await state()).at(-1)).toBe('ended');
  await page.getByRole('button', { name: 'Open plain' }).click();
  await expect(dialog.getByRole('button', { name: /microphone/i })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Previous' }).click();
  await dialog.getByRole('button', { name: 'Start microphone' }).click();
  await expect(dialog.getByRole('button', { name: 'Stop microphone' })).toBeVisible();
  await dialog.getByRole('link', { name: 'View image' }).click();
  await expect.poll(async () => (await state()).at(-1)).toBe('ended');
}

test.describe('microphone signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('S11-03 room and wall microphone', async ({ page }) => { await walkRoomMicrophone(page); });
});

test.describe('microphone signed in', () => {
  test.use({ storageState: async ({}, use, info) => {
    await use(path.join(os.tmpdir(), 'augmentrart-app-e2e-auth-state-' + info.project.name + '.json'));
  } });
  test('S11-03 room and wall microphone', async ({ page }) => { await walkRoomMicrophone(page); });
});

async function proveIndependentMicrophone(page: import('@playwright/test').Page) {
  test.setTimeout(120_000);
  const artist = { slug: 'mic-proof', name: 'Mic proof', bio: '' };
  const pieces = ['voice', 'plain'].map(slug => ({ slug, title: slug, description: '', artist, thumbnailUrl: '/image-placeholder.png' }));
  await page.route('**/api/pieces?*', route => route.fulfill({ json: { pieces, total: 2, limit: 100, offset: 0 } }));
  await page.route('**/api/artists/mic-proof?*', route => route.fulfill({ json: { artist, pieces, hasMore: false } }));
  await page.route('**/api/pieces/*', route => {
    const slug = new URL(route.request().url()).pathname.split('/').pop();
    const piece = pieces.find(p => p.slug === slug);
    const htmlCode = slug === 'voice' ? '<div id="augmentrart-settings" data-mic="on" data-instrument="synth" data-effects="chorus" data-recurring-audio="/files/0123456789abcdef0123456789abcdef"></div>' : '';
    return route.fulfill({ json: { piece: { ...piece, version: { htmlCode, cssCode: '', generatedCode: '' } } } });
  });
  await page.addInitScript(() => {
    const proof = window as unknown as { tracks: MediaStreamTrack[]; outputs: AnalyserNode[] };
    proof.tracks = []; proof.outputs = [];
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function(this: AudioNode, destination: AudioNode | AudioParam, ...args: number[]) {
      if (destination === this.context.destination) {
        const analyser = this.context.createAnalyser();
        Reflect.apply(connect, this, [analyser]); proof.outputs.push(analyser);
      }
      return Reflect.apply(connect, this, [destination, ...args]);
    } as typeof connect;
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain(); gain.gain.value = .15;
      const destination = context.createMediaStreamDestination();
      oscillator.connect(gain); gain.connect(destination); oscillator.start(); void context.resume();
      const track = destination.stream.getAudioTracks()[0]!;
      const stop = track.stop.bind(track);
      track.stop = () => { stop(); oscillator.stop(); void context.close(); };
      proof.tracks.push(track);
      return destination.stream;
    };
  });
  const output = () => page.evaluate(() => {
    const outputs = (window as unknown as { outputs: AnalyserNode[] }).outputs;
    return Math.max(0, ...outputs.map(analyser => {
      const samples = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(samples);
      return Math.max(...samples.map(Math.abs));
    }));
  });
  const tracks = () => page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.map(t => t.readyState));
  async function exercise() {
    const dialog = page.getByRole('dialog', { name: 'Microphone', exact: true });
    await expect(dialog).toBeVisible();
    expect(await tracks()).toEqual([]);
    await dialog.getByRole('button', { name: 'Start microphone' }).click();
    await expect(dialog.getByRole('button', { name: 'Stop microphone' })).toBeVisible();
    await expect.poll(tracks).toEqual(['live']);
    await dialog.getByRole('button', { name: 'Unmute microphone' }).click();
    await expect.poll(output).toBeGreaterThan(.01);
    await dialog.getByRole('button', { name: 'Mute microphone' }).click();
    await expect.poll(output).toBeLessThan(.001);
    await dialog.getByRole('button', { name: 'Stop microphone' }).click();
    await expect.poll(tracks).toEqual(['ended']);
  }
  for (const route of ['/piece/voice', '/view/voice']) {
    await page.goto(route);
    if (route.startsWith('/piece/')) await expect(page.getByRole('button', { name: 'Sound', exact: true })).toHaveAttribute('aria-pressed', 'false');
    else await expect(page.getByRole('button', { name: 'Sound engine off' })).toHaveAttribute('aria-pressed', 'false');
    await page.getByRole('button', { name: 'Microphone', exact: true }).click();
    await exercise();
    await page.getByRole('button', { name: 'Close Microphone' }).click();
  }
  await page.goto('/room');
  await page.getByRole('button', { name: 'Open voice' }).dispatchEvent('click');
  const overlay = page.getByRole('dialog', { name: 'Artwork full view' });
  await expect(overlay.getByRole('button', { name: 'Sound', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await overlay.getByRole('button', { name: 'Microphone', exact: true }).click();
  await exercise();
  await page.getByRole('button', { name: 'Close Microphone' }).click();
  await overlay.getByRole('button', { name: 'Next' }).click();
  await overlay.getByRole('button', { name: 'Piece controls' }).click();
  await expect(page.getByRole('dialog', { name: 'Piece controls' }).getByRole('button', { name: 'Microphone' })).toHaveCount(0);
  await expect(overlay.getByRole('button', { name: 'Microphone', exact: true })).toHaveCount(0);
}

test.describe('independent microphone signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('S13-24 surface and output', async ({ page }) => { await proveIndependentMicrophone(page); });
});

test.describe('independent microphone signed in', () => {
  test.use({ storageState: async ({}, use, info) => {
    await use(path.join(os.tmpdir(), 'augmentrart-app-e2e-auth-state-' + info.project.name + '.json'));
  } });
  test('S13-24 surface and output', async ({ page }) => { await proveIndependentMicrophone(page); });
});

test('regular piece view follows exhibit control declarations', async ({ page }) => {
  await page.route('**/api/pieces/control-test', route => route.fulfill({ json: { piece: {
    slug: 'control-test', title: 'Control test', description: '', artist: { slug: 'artist', name: 'Artist' },
    version: { htmlCode: '<div id="augmentrart-settings" data-instrument="synth" data-exhibit-piano="hide"></div>', cssCode: '', generatedCode: '' }
  } } }));
  await page.goto('/piece/control-test');
  await expect(page.getByRole('button', { name: 'Theremin', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Piano', exact: true })).toHaveCount(0);
});

async function walkRoomControls(page: import('@playwright/test').Page) {
  test.setTimeout(60_000);
  await page.addInitScript(() => {
    const NativeAudio = window.Audio;
    const state = window as unknown as { loops: HTMLAudioElement[] };
    state.loops = [];
    const cancel = window.cancelAnimationFrame.bind(window);
    const frames = new Set<number>();
    const request = window.requestAnimationFrame.bind(window);
    const frameState = window as unknown as { cancelledFrames: number };
    frameState.cancelledFrames = 0;
    window.requestAnimationFrame = callback => {
      const id = request(now => { frames.delete(id); callback(now); });
      frames.add(id); return id;
    };
    window.cancelAnimationFrame = id => { if (frames.delete(id)) frameState.cancelledFrames++; cancel(id); };
    window.Audio = function(src?: string) {
      const audio = new NativeAudio(src);
      state.loops.push(audio);
      return audio;
    } as unknown as typeof Audio;
  });
  await page.route('**/files/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', route => {
    const wav = Buffer.alloc(8044);
    wav.write('RIFF'); wav.writeUInt32LE(8036, 4); wav.write('WAVEfmt ', 8);
    wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(8000, 28);
    wav.writeUInt16LE(1, 32); wav.writeUInt16LE(8, 34);
    wav.write('data', 36); wav.writeUInt32LE(8000, 40); wav.fill(128, 44);
    return route.fulfill({ contentType: 'audio/wav', body: wav });
  });
  const pieces = ['draw', 'empty'].map((slug, i) => ({
    slug: 'surface-' + slug, title: i ? 'Empty surface' : 'Draw surface',
    description: '', artist: { slug: 'artist', name: 'Artist' }, thumbnailUrl: null
  }));
  await page.route(/\/api\/pieces\?/, route => route.fulfill({ json: { pieces, total: 2, limit: 100, offset: 0 } }));
  await page.route(/\/api\/pieces\/surface-(draw|empty)$/, route => {
    const piece = pieces[route.request().url().endsWith('draw') ? 0 : 1]!;
    const htmlCode = piece.slug.endsWith('draw')
      ? '<div id="augmentrart-settings" data-recurring-audio="/files/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"></div><canvas width="80" height="80"></canvas><script>document.querySelector("canvas").getContext("2d").fillRect(0,0,80,80)</script>'
      : '<canvas width="0" height="0"></canvas>';
    return route.fulfill({ json: { piece: { ...piece, version: { htmlCode, cssCode: '', generatedCode: '' } } } });
  });
  await page.goto('/room');
  const scene = page.locator('.room-scene');
  const world = scene.locator('.room-world');
  await expect(scene).toBeVisible();
  await expect(scene.locator('iframe').first()).toBeAttached();
  const position = () => world.evaluate(el => (el as HTMLElement).style.transform);
  const reset = async () => {
    const toggle = scene.getByRole('button', { name: 'Piece controls' });
    await toggle.click();
    await scene.getByRole('button', { name: 'Reset view' }).click();
    await toggle.click();
  };
  const forward = scene.getByRole('button', { name: 'Forward', exact: true });
  const back = scene.getByRole('button', { name: 'Back', exact: true });
  await reset();
  const initial = await position();
  await forward.click();
  const one = await position();
  expect(one).not.toBe(initial);
  await back.click();
  expect(await position()).toBe(initial);
  const box = await forward.boundingBox();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await expect.poll(position).not.toBe(initial);
  await page.waitForTimeout(160);
  expect(await position()).not.toBe(one);
  await page.mouse.up();
  for (const release of ['blur', 'pointerleave'] as const) {
    await reset();
    const box = await forward.boundingBox();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.down();
    if (release === 'blur') await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    else await page.mouse.move(box!.x - 5, box!.y + box!.height / 2);
    const stopped = await position();
    await page.waitForTimeout(160);
    expect(await position()).toBe(stopped);
    await page.mouse.up();
  }
  await reset();
  await page.keyboard.down('ArrowUp');
  const cancelledBefore = await page.evaluate(() => (window as unknown as { cancelledFrames: number }).cancelledFrames);
  await page.getByRole('link', { name: 'AugmentrART home' }).evaluate((link: HTMLAnchorElement) => link.click());
  await expect(scene).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => (window as unknown as { cancelledFrames: number }).cancelledFrames)).toBeGreaterThan(cancelledBefore);
  await page.keyboard.up('ArrowUp');
  await page.goto('/room');
  await expect(scene).toBeVisible();
  const released = await position();
  await page.waitForTimeout(120);
  expect(await position()).toBe(released);
  const cancelBox = await forward.boundingBox();
  await page.mouse.move(cancelBox!.x + cancelBox!.width / 2, cancelBox!.y + cancelBox!.height / 2);
  await page.mouse.down();
  await forward.dispatchEvent('pointercancel', { pointerId: 1 });
  const cancelled = await position();
  await page.waitForTimeout(120);
  expect(await position()).toBe(cancelled);
  await page.mouse.up();
  await reset();
  await forward.focus();
  await page.keyboard.press('ArrowUp');
  expect(await position()).not.toBe(initial);
  await scene.focus();
  await page.keyboard.press('ArrowDown');
  expect(await position()).toBe(initial);
  await page.evaluate(() => { const input = document.createElement('input'); input.id = 'room-test-input'; document.body.append(input); input.focus(); });
  await page.keyboard.press('ArrowUp');
  expect(await position()).toBe(initial);
  await page.locator('#room-test-input').evaluate(el => el.remove());
  const forwardBox = await forward.boundingBox();
  await page.mouse.move(forwardBox!.x + forwardBox!.width / 2, forwardBox!.y + forwardBox!.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1800);
  const wallPosition = await position();
  await page.waitForTimeout(160);
  expect(await position()).toBe(wallPosition);
  await page.mouse.up();
  await reset();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(scene.frameLocator('iframe[title="Draw surface"]').locator('canvas')).toBeAttached();
  const download = page.waitForEvent('download', { timeout: 15_000 });
  await scene.getByRole('button', { name: 'Take screenshot' }).click();
  expect((await download).suggestedFilename()).toBe('room-view.png');
  await scene.getByRole('button', { name: 'View slideshow' }).click();
  const overlay = page.getByRole('dialog', { name: 'Artwork full view' });
  await expect(overlay).toBeVisible();
  const paused = () => page.evaluate(() => (window as unknown as { loops: HTMLAudioElement[] }).loops.at(-1)?.paused);
  await overlay.getByRole('button', { name: 'Sound engine off' }).click();
  await expect.poll(paused).toBe(false);
  await overlay.getByRole('button', { name: 'Mute', exact: true }).click();
  await expect.poll(paused).toBe(true);
  await overlay.getByRole('button', { name: 'Unmute', exact: true }).click();
  await expect.poll(paused).toBe(false);
  await expect(overlay.frameLocator('iframe').locator('canvas')).toBeAttached();
  const overlayDownload = page.waitForEvent('download', { timeout: 15_000 });
  await overlay.getByRole('button', { name: 'Take screenshot' }).click();
  expect((await overlayDownload).suggestedFilename()).toBe('surface-draw.png');
  await overlay.getByRole('button', { name: 'Next' }).click();
  await overlay.getByRole('button', { name: 'Take screenshot' }).click();
  await expect(overlay.getByText('No picture could be taken.')).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await overlay.getByRole('button', { name: 'Close', exact: true }).click();
  await page.route(/\/api\/artists\/artist\?/, route => route.fulfill({ json: {
    artist: { slug: 'artist', name: 'Artist' }, pieces, hasMore: false
  } }));
  await page.goto('/artist/artist/wall');
  await page.getByRole('button', { name: 'Open Draw surface' }).click();
  const wallOverlay = page.getByRole('dialog', { name: 'Artwork full view' });
  await expect(wallOverlay).toBeVisible();
  await expect(wallOverlay.locator('.exhibit-viewer > .exhibit-controls')).toHaveCount(0);
  await expect(wallOverlay.frameLocator('iframe').locator('canvas')).toBeAttached();
  const wallDownload = page.waitForEvent('download', { timeout: 15_000 });
  await wallOverlay.getByRole('button', { name: 'Take screenshot' }).click();
  expect((await wallDownload).suggestedFilename()).toBe('surface-draw.png');
  await wallOverlay.getByRole('button', { name: 'Reset view' }).click();
  await expect(wallOverlay.locator('iframe')).toBeAttached();
  await wallOverlay.getByRole('button', { name: 'Close', exact: true }).click();
}

test.describe('room controls signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('hold, keyboard and screenshots', async ({ page }) => walkRoomControls(page));
});

test.describe('room controls signed in', () => {
  test.skip(!process.env.VITE_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY || !process.env.E2E_CLERK_USER_EMAIL, 'Clerk test configuration required');
  test.use({ storageState: async ({}, use, info) => {
    await use(path.join(os.tmpdir(), `augmentrart-app-e2e-auth-state-${info.project.name}.json`));
  } });
  test('hold, keyboard and screenshots', async ({ page }) => walkRoomControls(page));
});

async function walkImageView(page: import('@playwright/test').Page) {
  const picture = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="teal"/><circle cx="320" cy="240" r="90" fill="gold"/></svg>';
  await page.route('**/api/pieces?*', route => route.fulfill({ json: {
    pieces: [
      { slug: 'image-proof', title: 'Image proof', thumbnailUrl: '/image-proof.svg' },
      { slug: 'no-image-proof', title: 'No image proof', thumbnailUrl: null },
    ], total: 2,
  } }));
  await page.route('**/image-proof.svg', route => route.fulfill({ contentType: 'image/svg+xml', body: picture }));
  await page.goto('/room/image/image-proof');
  const scene = page.locator('.image-room__scene');
  const image = page.locator('.image-room__art img');
  await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  const hitPicture = () => image.evaluate(el => {
    const box = el.getBoundingClientRect();
    return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === el;
  });
  await expect.poll(hitPicture).toBe(true);
  const walls = page.locator('.image-room__walls');
  const before = await walls.evaluate(el => getComputedStyle(el).transform);
  const box = await scene.boundingBox();
  if (!box) throw new Error('Scene has no box');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 + 20, { steps: 4 });
  await page.mouse.up();
  expect(await walls.evaluate(el => getComputedStyle(el).transform)).not.toBe(before);
  await expect.poll(hitPicture).toBe(true);
  await scene.focus();
  const dragged = await walls.evaluate(el => getComputedStyle(el).transform);
  await page.keyboard.press('ArrowLeft');
  expect(await walls.evaluate(el => getComputedStyle(el).transform)).not.toBe(dragged);
  await expect.poll(hitPicture).toBe(true);
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight');
  for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowDown');
  await expect(walls).toHaveAttribute('style', /rotateX\(35deg\) rotateY\(55deg\)/);
  await expect.poll(hitPicture).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.goto('/room/image/no-image-proof');
  await expect(page.getByText('Image unavailable.')).toBeVisible();
  await expect(page.getByRole('button', { name: /Fullscreen|Embed code/ })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test.describe('image view signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('paints and orbits the picture', async ({ page }) => walkImageView(page));
});

test.describe('image view signed in', () => {
  test.use({ storageState: async ({}, use, info) => {
    await use(path.join(os.tmpdir(), `augmentrart-app-e2e-auth-state-${info.project.name}.json`));
  } });
  test('paints and orbits the picture', async ({ page }) => walkImageView(page));
});

test('room scheme controls at phone and desktop widths', async ({ page }) => {
  test.setTimeout(60000);
  const piece = { slug: 'scheme-proof', title: 'Scheme proof', description: '',
    artist: { slug: 'artist', name: 'Artist' }, thumbnailUrl: null };
  await page.route(/\/api\/pieces\?/, route => route.fulfill({ json: { pieces: [piece], total: 1 } }));
  await page.route(/\/api\/pieces\/scheme-proof$/, route => route.fulfill({ json: {
    piece: { ...piece, version: { htmlCode: '<p>Proof</p>', cssCode: '', generatedCode: '' } }
  } }));
  for (const width of [375, 1280, 1920]) {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 1073 });
    await page.goto('/room');
    const scene = page.locator('.room-scene');
    const world = scene.locator('.room-world');
    const position = () => world.evaluate(el => (el as HTMLElement).style.transform);
    await expect(world).toBeAttached();
    await scene.focus();
    const initial = await position();
    await page.keyboard.press('ArrowUp');
    await expect.poll(position).not.toBe(initial);
    await page.keyboard.down('ArrowUp');
    const held = await position();
    await expect.poll(position).not.toBe(held);
    await page.keyboard.up('ArrowUp');
    const released = await position();
    await page.waitForTimeout(100);
    expect(await position()).toBe(released);
    const cross = scene.locator('.scheme-cross');
    const zoom = scene.getByRole('slider', { name: 'Zoom' });
    const controls = scene.getByRole('button').filter({ visible: true });
    for (const control of await controls.all()) {
      const box = await control.boundingBox();
      if (box && await control.evaluate(el => Boolean(el.closest('.scheme-button-group, .scheme-cross')))) {
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
    }
    for (const name of ['Forward', 'Back', 'Left', 'Right']) {
      const button = cross.getByRole('button', { name, exact: true });
      await button.focus();
      await expect(button).toBeFocused();
    }
    const beforeCross = await position();
    await cross.getByRole('button', { name: 'Forward' }).click();
    await expect.poll(position).not.toBe(beforeCross);
    await zoom.focus();
    const beforeZoom = await position();
    await page.keyboard.press('ArrowUp');
    await expect.poll(position).not.toBe(beforeZoom);
    const zoomBox = await zoom.boundingBox();
    expect(zoomBox!.width).toBeGreaterThanOrEqual(44);
    await page.mouse.click(zoomBox!.x + zoomBox!.width / 2, zoomBox!.y + 10);
    const jumped = await position();
    await page.mouse.move(zoomBox!.x + zoomBox!.width / 2, zoomBox!.y + zoomBox!.height / 2);
    await page.mouse.wheel(0, 120);
    // Wheel over the slider remains a panel control; use the scene edge for room zoom.
    await page.mouse.move(2, 150);
    await page.mouse.wheel(0, 120);
    await expect.poll(position).not.toBe(jumped);
    const panel = scene.getByRole('button', { name: 'Piece controls' });
    await panel.focus();
    await page.keyboard.press('Enter');
    await expect(scene.getByLabel('Piece controls', { exact: true }).last()).toBeVisible();
    for (const control of await scene.locator('.scheme-settings :is(button, input, select, a)').all()) {
      await control.focus();
      await expect(control).toBeFocused();
      const box = await control.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
    await scene.getByRole('button', { name: 'Turn left' }).click();
    await scene.getByRole('button', { name: 'Turn right' }).click();
    await scene.getByRole('button', { name: 'Reset view' }).click();
    expect(await position()).toBe(initial);
    await page.keyboard.press('Escape');
    await expect(panel).toBeFocused();
    await scene.getByRole('button', { name: 'Expand view' }).click();
    await expect(page.locator('.room-toolbar')).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(page.locator('.room-toolbar')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('still, one-frame, ready-signal, and animation-loop canvases produce thumbnails', async ({ page }) => {
  const { buildPieceDocument } = await import('../../src/core/pieceDocument.js');
  const cases = [
    { name: 'still canvas', code: "const c=document.querySelector('canvas').getContext('2d');c.fillStyle='red';c.fillRect(0,0,320,240);" },
    { name: 'one-frame canvas', code: "const c=document.querySelector('canvas').getContext('2d');c.fillStyle='red';c.fillRect(0,0,320,240);requestAnimationFrame(()=>{});" },
    { name: 'ready-signal canvas', html: '<canvas data-thumbnail-wait width="320" height="240"></canvas>', code: "const c=document.querySelector('canvas').getContext('2d');c.fillStyle='red';c.fillRect(0,0,320,240);dispatchEvent(new Event('augmentrart:thumbnail-ready'));" },
    { name: 'animation-loop canvas', code: "const c=document.querySelector('canvas').getContext('2d');function paint(){c.fillStyle='red';c.fillRect(0,0,320,240);requestAnimationFrame(paint)}requestAnimationFrame(paint);" },
  ];
  for (const item of cases) {
    const doc = buildPieceDocument({ title: item.name, thumbnailCapture: true, version: {
      htmlCode: item.html ?? '<canvas width="320" height="240"></canvas>', cssCode: '', generatedCode: item.code,
    } });
    const result = await page.evaluate(async doc => {
      const frame = document.createElement('iframe'); frame.setAttribute('sandbox', 'allow-scripts'); frame.srcdoc = doc;
      document.body.append(frame);
      return await new Promise<boolean>(resolve => {
        const timeout = setTimeout(() => resolve(false), 1500);
        addEventListener('message', function receive(event) {
          if (event.source !== frame.contentWindow || event.data?.type !== 'augmentrart:thumbnail') return;
          clearTimeout(timeout); removeEventListener('message', receive); frame.remove(); resolve(Boolean(event.data.image));
        });
        frame.onload = () => frame.contentWindow?.postMessage({ type: 'augmentrart:capture', request: 'canvas-test' }, '*');
      });
    }, doc);
    expect(result, item.name).toBe(true);
  }
});

test('mocked uploads page ignores double Replace and Restore presses in flight', async ({ page }) => {
  const state = { current: 'original', previous: null as string | null, next: 1, replaceCalls: 0, restoreCalls: 0 };
  const app = express();
  const vite = await createServer({ configFile: false, server: { middlewareMode: true },
    plugins: [{ name: 'uploads-proof-auth', enforce: 'pre', resolveId(id) { if (id === '@clerk/react') return resolvePath('tests/walkFixesAuth.ts'); } }] });
  app.get('/workspace/uploads', (_request, response) => response.type('html').send(
    '<!doctype html><html><body><div id="root"></div><script type="module" src="/tests/uploadsGuard.mount.tsx"></script></body></html>'));
  app.get('/api/uploads', (_request, response) => response.json({
    files: [{ id: 'file-proof', name: 'original.png', role: 'image', sizeBytes: 10, createdAt: new Date(0).toISOString(),
      access: 'proof', title: 'Original file', description: '', altText: 'Original image', state: 'ready', usedIn: [], hasPrevious: state.previous !== null }],
    total: 1, maxBytes: 10_000,
  }));
  app.put('/api/uploads/:id/content', async (_request, response) => {
    state.replaceCalls++;
    await new Promise(resolve => setTimeout(resolve, 350));
    state.previous = state.current;
    state.current = `replacement-${state.next++}`;
    response.status(204).end();
  });
  app.post('/api/uploads/:id/restore', async (_request, response) => {
    state.restoreCalls++;
    await new Promise(resolve => setTimeout(resolve, 350));
    [state.current, state.previous] = [state.previous!, state.current];
    response.status(204).end();
  });
  app.get('/__proof-state', (_request, response) => response.json(state));
  app.use(vite.middlewares);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    await page.goto(base + '/workspace/uploads');
    const row = page.locator('.uploads__row');
    await expect(row.getByText('Original file', { exact: true })).toBeVisible();

    await row.getByRole('button', { name: 'Replace file' }).first().click();
    await row.locator('input[type=file]').setInputFiles({ name: 'replacement.png', mimeType: 'image/png', buffer: Buffer.from('replacement') });
    await row.locator('.uploads__question').getByRole('button', { name: 'Replace file' }).dblclick();
    await expect(page.getByRole('status')).toContainText('File replaced');
    let snapshot = await (await page.request.get(base + '/__proof-state')).json();
    expect(snapshot).toMatchObject({ current: 'replacement-1', previous: 'original', next: 2, replaceCalls: 1, restoreCalls: 0 });

    await row.getByRole('button', { name: 'Restore previous file' }).click();
    await row.locator('.uploads__question').getByRole('button', { name: 'Restore previous file' }).dblclick();
    await expect(page.getByRole('status')).toContainText('Previous file restored');
    snapshot = await (await page.request.get(base + '/__proof-state')).json();
    expect(snapshot).toMatchObject({ current: 'original', previous: 'replacement-1', next: 2, replaceCalls: 1, restoreCalls: 1 });
  } finally { server.close(); await vite.close(); }
});

test('model-viewer thumbnail capture bounds high-DPR PNG dimensions', async ({ page }) => {
  const { buildPieceDocument } = await import('../../src/core/pieceDocument.js');
  const doc = buildPieceDocument({ title: 'High DPR model', thumbnailCapture: true, version: {
    htmlCode: '<model-viewer></model-viewer>', cssCode: '', generatedCode: `
      const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=960;
      canvas.getContext('2d').fillRect(0,0,1280,960);
      const model=document.querySelector('model-viewer');model.loaded=true;model.toDataURL=()=>canvas.toDataURL('image/png');`,
  } });
  const result = await page.evaluate(async doc => {
    const frame = document.createElement('iframe'); frame.setAttribute('sandbox', 'allow-scripts'); frame.srcdoc = doc;
    return await new Promise<{ width: number; height: number; type: string }>(resolve => {
      function receive(event: MessageEvent) {
        if (event.source !== frame.contentWindow || event.data?.type !== 'augmentrart:thumbnail' || !event.data.image) return;
        removeEventListener('message', receive); frame.remove();
        const bytes = Uint8Array.from(atob(event.data.image.slice(22)), c => c.charCodeAt(0));
        const view = new DataView(bytes.buffer);
        resolve({ width: view.getUint32(16), height: view.getUint32(20), type: event.data.image.slice(5, 21) });
      }
      addEventListener('message', receive);
      frame.onload = () => frame.contentWindow?.postMessage({ type: 'augmentrart:capture', request: 'model-test' }, '*');
      document.body.append(frame);
    });
  }, doc);
  expect(result).toEqual({ width: 640, height: 480, type: 'image/png;base64' });
});

test('mocked admin shows backfill counts, failures and stopped early status', async ({ page }) => {
  const app = express();
  const vite = await createServer({ configFile: false, server: { middlewareMode: true },
    plugins: [{ name: 'admin-backfill-auth', enforce: 'pre', resolveId(id) { if (id === '@clerk/react') return resolvePath('tests/walkFixesAuth.ts'); } }] });
  app.get('/admin-proof', (_request, response) => response.type('html').send(
    '<!doctype html><html><body><div id="root"></div><script type="module" src="/tests/adminBackfill.mount.tsx"></script></body></html>'));
  app.use(vite.middlewares);
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  try {
    await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/admin-proof`);
    await page.getByRole('button', { name: 'Fill missing thumbnails' }).click();
    await expect(page.getByRole('status')).toContainText('Thumbnails saved: 2. Skipped: 1.');
    await expect(page.getByText('Quiet Night Sky — No image')).toBeVisible();
    await expect(page.getByText('Run stopped early')).toBeVisible();
  } finally { server.close(); await vite.close(); }
});
