import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { clerk } from '@clerk/testing/playwright';
import pg from 'pg';
import { build } from 'esbuild';
import { CLICK_HELPER_SCRIPT } from '../../src/core/clickHelper.js';

function isLocalUrl(value: string) {
  try { const host = new URL(value).hostname.replace(/^\[|\]$/g, ''); return host === 'localhost' || host === '::1' || /^127(?:\.\d{1,3}){3}$/.test(host); }
  catch { return false; }
}

async function expectNoSidewaysScroll(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

// A piece that computes its click position itself, in the shape the stub's repair answer rewrites.
const unrepaired = `const interactionArea = document.querySelector('main');
const createRipple = (left, top) => {};
interactionArea.addEventListener('click', (e) => {
  const rect = interactionArea.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const percent = (y / rect.height) * 40 + 10;
  createRipple(e.clientX, e.clientY);
});`;

test.describe('click control, signed in, with the stub', () => {
  const missing = ['VITE_CLERK_PUBLISHABLE_KEY', 'CLERK_SECRET_KEY', 'E2E_CLERK_USER_EMAIL', 'DATABASE_URL'].filter((name) => !process.env[name]);
  const reason = process.env.E2E_BASE_URL && !isLocalUrl(process.env.E2E_BASE_URL) ? 'E2E_BASE_URL points to a non-local host; signed-in specs run only against the local app.'
    : missing.length ? `Missing ${missing.join(', ')}; this flow needs the configured test user and the local database.`
      : !isLocalUrl(process.env.DATABASE_URL!) ? 'DATABASE_URL is not a local database; the spec writes the run ledger and will not touch it.'
        : undefined;
  if (reason) console.warn(`[e2e clickControl] Signed-in flow skipped: ${reason}`);
  test.skip(Boolean(reason), reason ?? 'Signed-in flow unavailable.');

  let database: pg.Pool;
  let authorization: string;
  let lastRunId: number | undefined;
  let made: string | undefined;

  test.beforeAll(() => { if (!reason) database = new pg.Pool({ connectionString: process.env.DATABASE_URL }); });
  test.afterAll(async () => { await database?.end(); });

  test.beforeEach(async ({ page }) => {
    made = undefined; lastRunId = undefined;
    await page.goto('/');
    await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
    const pending = page.waitForRequest((request) => request.url().endsWith('/api/me') && Boolean(request.headers().authorization));
    await page.goto('/account');
    authorization = (await pending).headers().authorization!;
    const status = await (await page.request.get('/api/ai/status', { headers: { Authorization: authorization } })).json() as { stub?: boolean };
    test.skip(status.stub !== true, 'The server does not report the AI stub; this spec runs nothing against a real provider.');
    lastRunId = (await database.query<{ id: number }>('SELECT COALESCE(max(id), 0)::int AS id FROM ai_runs')).rows[0]!.id;
  });

  test.afterEach(async ({ page }) => {
    if (made) await page.request.delete(`/api/workspace/pieces/${encodeURIComponent(made)}`, { headers: { Authorization: authorization } });
    if (lastRunId !== undefined) await database.query('DELETE FROM ai_runs WHERE id > $1', [lastRunId]);
  });

  test('piece controls save, reload, undo and change through the stub', async ({ page }) => {
    await page.goto('/workspace');
    await page.getByRole('button', { name: 'New piece' }).click();
    await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
    await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
    made = new URL(page.url()).pathname.split('/').at(-1)!;
    const controls = page.getByRole('region', { name: 'Controls' });
    const camera = controls.getByLabel('Camera', { exact: true });
    const kind = controls.getByLabel('Piece kind');
    await camera.selectOption('on');
    await kind.selectOption('3d');
    await controls.getByLabel('Instrument', { exact: true }).selectOption('synth');
    await controls.getByLabel('Immersive · Camera').selectOption('off');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Saved as version 2.' })).toBeVisible();
    await page.reload();
    await expect(camera).toHaveValue('on');
    await expect(kind).toHaveValue('3d');
    await expect(page.frameLocator('iframe').locator('#augmentrart-settings')).toHaveAttribute('data-piece-kind', '3d');
    await expectNoSidewaysScroll(page);
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(kind).toHaveValue('auto');
    await expect(camera).toHaveValue('off');
    await page.getByLabel('What should change').selectOption({ label: 'Settings' });
    await page.getByLabel('Describe the change').fill('[stub:control piece-kind 2d] Set piece kind to 2D.');
    await page.getByRole('button', { name: 'Change it' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Changed. Saved as version' })).toBeVisible();
    await expect(kind).toHaveValue('2d');
    await page.reload();
    await expect(kind).toHaveValue('2d');
    await expectNoSidewaysScroll(page);
  });

  test('the editor and AI settings door read the same placement', async ({ page }) => {
    await page.goto('/workspace');
    await page.getByRole('button', { name: 'New piece' }).click();
    await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
    await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
    made = new URL(page.url()).pathname.split('/').at(-1)!;
    await page.getByRole('tab', { name: 'JS', exact: true }).click();
    await page.getByLabel('JS code').fill('window.augmentrartPoint(event, document.body);');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Saved as version' })).toBeVisible();
    const list = page.getByLabel('Where new things appear when you click');
    await list.selectOption('bottom');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Saved as version' })).toBeVisible();
    await list.selectOption('exact');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Saved as version' })).toBeVisible();

    await page.getByLabel('What should change').selectOption({ label: 'Settings' });
    await page.getByLabel('Describe the change').fill('[stub:settings] Put new things at the top.');
    const answer = page.waitForResponse(r => r.url().endsWith('/edits') && r.request().method() === 'POST');
    await page.getByRole('button', { name: 'Change it' }).click();
    const response = await answer;
    expect(response.status()).toBe(201);
    const result = await response.json() as { version: { htmlCode: string } };
    expect(result.version.htmlCode).toContain('data-click-placement="top"');
    await expect(list).toHaveValue('top');
    await page.reload();
    await expect(list).toHaveValue('top');
  });

  test('repair, choose a value, save, reload, and undo', async ({ page }) => {
    await page.goto('/workspace');
    await page.getByRole('button', { name: 'New piece' }).click();
    await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
    await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
    made = new URL(page.url()).pathname.split('/').filter(Boolean).at(-1)!;

    const clicks = page.getByRole('region', { name: 'Clicks' });
    const fix = clicks.getByRole('button', { name: 'Make clicks land where I click' });
    const list = clicks.getByLabel('Where new things appear when you click');
    const save = page.getByRole('button', { name: 'Save', exact: true });
    const html = page.getByLabel('HTML code');
    const saved = (version: number) => expect(page.getByRole('status').filter({ hasText: `Saved as version ${version}.` })).toBeVisible();

    await html.fill('<main>Tap here</main>');
    await page.getByRole('tab', { name: 'JS', exact: true }).click();
    await page.getByLabel('JS code').fill(unrepaired);
    await expect(fix).toBeDisabled();
    await expect(clicks.getByText('Save your changes first.')).toBeVisible();
    await save.click();
    await saved(2);
    await expect(fix).toBeEnabled();
    await expect(clicks.getByText('Uses one AI run and saves a new version.')).toBeVisible();
    await expect(list).toHaveCount(0);

    // Settings in the AI box cannot act before the repair.
    await page.getByLabel('What should change').selectOption({ label: 'Settings' });
    await page.getByLabel('Describe the change').fill('Put new things near the top.');
    await page.getByRole('button', { name: 'Change it' }).click();
    await expect(page.locator('.editor__edit-error')).toHaveText('Use Make clicks land where I click first.');

    await clicks.getByText('Platform code').click();
    expect(await clicks.getByLabel('Click helper script').textContent()).toBe(CLICK_HELPER_SCRIPT);
    await expect(clicks.getByText('Added by the platform when the piece runs. Not stored in your piece.')).toBeVisible();
    await expect(clicks.getByText('No settings element yet. The platform reads the value as: Exactly where I click.')).toBeVisible();
    await expectNoSidewaysScroll(page);

    // Hold the answer until the running words are seen.
    let release = () => {};
    const held = new Promise<void>((resolve) => { release = resolve; });
    await page.route('**/repairs/click-placement', async (route) => { await held; await route.continue(); }, { times: 1 });
    await fix.focus();
    await page.keyboard.press('Enter');
    await expect(clicks.getByRole('status')).toHaveText('Fixing where clicks land. This can take a few minutes.');
    release();
    await expect(clicks.getByRole('status')).toHaveText('Fixed. Saved as version 3. Undo takes it back.');
    await expect(page.getByLabel('JS code')).toHaveValue(/window\.augmentrartPoint\(e, interactionArea\)/);
    await expect(fix).toHaveCount(0);
    await expect(list).toHaveValue('exact');
    await page.getByRole('tab', { name: 'HTML', exact: true }).click();
    const element = (value: string) => `<div id="augmentrart-settings" data-click-placement="${value}" hidden></div>`;
    await expect(html).toHaveValue(`<main>Tap here</main>${element('exact')}`);
    await expect(clicks.getByLabel('Settings element')).toHaveText(element('exact'));

    // The list is reached and used by keyboard.
    await list.focus();
    await list.selectOption('bottom');
    await expect(list).toBeFocused();
    await expect(html).toHaveValue(`<main>Tap here</main>${element('bottom')}`);
    await expect(clicks.getByLabel('Settings element')).toHaveText(element('bottom'));
    await expect(page.frameLocator('iframe').locator('#augmentrart-settings')).toHaveAttribute('data-click-placement', 'bottom');
    await expectNoSidewaysScroll(page);
    await save.click();
    await saved(4);
    await page.reload();
    await expect(list).toHaveValue('bottom');

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(list).toHaveValue('exact');
    await expect(html).toHaveValue(`<main>Tap here</main>${element('exact')}`);
    await expectNoSidewaysScroll(page);
  });
});

test.describe('immersive forms', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  const setting = (kind: string) => `<div id="augmentrart-settings" data-piece-kind="${kind}" hidden></div>`;
  const positions = Buffer.from(new Float32Array([-1, 0, 0, 1, 0, 0, 0, 1, 0]).buffer).toString('base64');
  const gltf = { asset: { version: '2.0' }, buffers: [{ uri: 'data:application/octet-stream;base64,' + positions, byteLength: 36 }],
    bufferViews: [{ buffer: 0, byteLength: 36 }], accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [-1,0,0], max: [1,1,0] }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }], nodes: [{ mesh: 0 }], scenes: [{ nodes: [0] }], scene: 0 };
  const model = 'data:model/gltf+json;base64,' + Buffer.from(JSON.stringify(gltf)).toString('base64');
  const cases = [
    { name: '2D gallery form', htmlCode: '<main>Gallery art</main>', generatedCode: '', form: 'gallery' },
    { name: '2D gallery form, fullscreen', htmlCode: '<main>Gallery art</main>', generatedCode: '', form: 'gallery', fullscreen: true },
    { name: '3D world form A-Frame', htmlCode: '<a-scene embedded><a-box></a-box></a-scene>', generatedCode: '', form: 'world' },
    { name: '3D world form three.js', htmlCode: '', generatedCode: 'const scene=new THREE.Scene()', form: 'world' },
    { name: '3D world form model', htmlCode: `<model-viewer src="${model}" camera-controls></model-viewer>`, generatedCode: '', form: 'world' },
    { name: '3D world form, fullscreen', htmlCode: '<a-scene></a-scene>', generatedCode: '', form: 'world', fullscreen: true },
    { name: 'failed piece in gallery', htmlCode: '', generatedCode: "throw Error('test')", form: 'gallery', failed: true },
    { name: 'failed piece in world', htmlCode: setting('3d'), generatedCode: "throw Error('test')", form: 'world', failed: true },
    { name: '3D overridden to 2D', htmlCode: setting('2d') + '<a-scene></a-scene>', generatedCode: '', form: 'gallery' },
    { name: '2D overridden to 3D', htmlCode: setting('3d') + '<main>Flat</main>', generatedCode: '', form: 'world' },
  ];
  for (const item of cases) test(item.name, async ({ page }, info) => {
    await page.route('**/api/pieces/tidal-orbit', async route => {
      const response = await route.fetch();
      const data = await response.json();
      Object.assign(data.piece.version, { htmlCode: item.htmlCode, generatedCode: item.generatedCode, cssCode: '' });
      await route.fulfill({ json: data });
    });
    await page.goto('/piece/tidal-orbit');
    await page.getByRole('link', { name: 'VR', exact: true }).click();
    const form = page.locator('.immersive-' + item.form);
    await expect(form).toBeVisible();
    await expect(form.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts');
    await expect(page.getByRole('button', { name: 'Reset view' })).toBeVisible();
    if (item.fullscreen) {
      await page.getByRole('button', { name: 'Fullscreen', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Exit fullscreen' })).toBeVisible();
      await page.getByRole('button', { name: 'Exit fullscreen' }).click();
    }
    if (item.failed) await expect(page.getByText('This piece could not run.')).toBeVisible();
    else {
      if (item.form === 'gallery') {
        await form.focus();
        await page.keyboard.press('ArrowLeft');
        await expect(form.locator('.gallery-room')).toHaveAttribute('style', /translate3d\(12px, 0px, 0px\)/);
      }
      await page.getByRole('button', { name: 'Reset view' }).click();
      if (item.form === 'gallery') await expect(form.locator('.gallery-room')).toHaveAttribute('style', /translate3d\(0px, 0px, 0px\)/);
    }
    const dir = path.join(os.tmpdir(), 'augmentrart-s8-07-evidence');
    await fs.mkdir(dir, { recursive: true });
    await page.screenshot({ path: path.join(dir, info.project.name + '-' + item.name.replace(/[^a-z0-9]+/gi, '-') + '.png') });
    await page.getByRole('link', { name: 'Back to piece' }).click();
    await expect(page.getByRole('link', { name: 'VR', exact: true })).toBeVisible();
  });
});

test.describe('immersive follow-up', () => {
  for (const form of ['gallery', 'world'] as const) {
    test(form + ' direction buttons move the view by mouse and touch', async ({ page }, info) => {
      const worldCode = `window.testCamera={position:{x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}},rotation:{x:0,y:0,z:0}};
        document.querySelector('a-scene').camera={el:{object3D:window.testCamera,hasAttribute:()=>false}};`;
      await page.route('**/api/pieces/tidal-orbit', async route => {
        const response = await route.fetch();
        const data = await response.json();
        Object.assign(data.piece.version, { htmlCode: form === 'world'
          ? '<div id="augmentrart-settings" data-piece-kind="3d" hidden></div><a-scene></a-scene>'
          : '<main>Gallery art</main>', generatedCode: form === 'world' ? worldCode : '', cssCode: '' });
        await route.fulfill({ json: data });
      });
      await page.goto('/piece/tidal-orbit');
      await page.getByRole('link', { name: 'VR', exact: true }).click();
      const region = page.locator('.immersive-' + form);
      await expect(region).toBeVisible();
      const up = page.getByRole('button', { name: 'Move Up' });
      await expect(up).toBeVisible();
      if (info.project.name === 'phone') await up.tap(); else await up.click();
      if (form === 'gallery') {
        await expect(region.locator('.gallery-room')).not.toHaveAttribute('style', /translate3d\(0px, 0px, 0px\)/);
      } else {
        const camera = page.frameLocator('.immersive-world iframe');
        await expect.poll(() => camera.locator('body').evaluate(() => (window as unknown as {testCamera:{position:{z:number}}}).testCamera.position.z)).toBeLessThan(0);
      }
      await page.getByRole('button', { name: 'Reset view' }).click();
      if (form === 'gallery') await expect(region.locator('.gallery-room')).toHaveAttribute('style', /translate3d\(0px, 0px, 0px\)/);
      const dir = '/private/tmp/augmentrart-s8-12-evidence';
      await fs.mkdir(dir, { recursive: true });
      await page.screenshot({ path: path.join(dir, info.project.name + '-' + form + '.png') });
    });
  }

  test('gallery overlay opens, interacts, closes with X and Escape, and preserves the room', async ({ page }, info) => {
    const three = await build({ stdin: { contents: "export * from 'three'", resolveDir: process.cwd() },
      bundle: true, format: 'iife', globalName: 'THREE', write: false });
    await page.route('https://example.test/three.js', route => route.fulfill({
      contentType: 'application/javascript', body: three.outputFiles[0].text,
    }));
    await page.route('**/api/pieces/tidal-orbit', async route => {
      const response = await route.fetch();
      const data = await response.json();
      Object.assign(data.piece.version, {
        htmlCode: '<div id="augmentrart-settings" data-piece-kind="2d" hidden></div><script src="https://example.test/three.js"></script>',
        generatedCode: `const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,100);
          camera.position.z=4;
          const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setSize(innerWidth,innerHeight);
          document.body.appendChild(renderer.domElement);
          const cube=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.5,1.5),new THREE.MeshNormalMaterial()); scene.add(cube);
          renderer.render(scene,camera);
          renderer.domElement.addEventListener('click',()=>{cube.rotation.y+=1;renderer.render(scene,camera);document.body.dataset.touched='yes'});`,
        cssCode: '',
      });
      await route.fulfill({ json: data });
    });
    await page.goto('/piece/tidal-orbit');
    await page.getByRole('link', { name: 'VR', exact: true }).click();
    const gallery = page.locator('.immersive-gallery');
    await gallery.focus();
    await page.keyboard.press('ArrowLeft');
    const room = gallery.locator('.gallery-room');
    const before = await room.getAttribute('style');
    await page.getByRole('button', { name: 'Open artwork full view' }).click();
    const dialog = page.getByRole('dialog', { name: 'Artwork full view' });
    await expect(dialog.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts');
    const art = page.frameLocator('.gallery-overlay iframe');
    await art.locator('canvas').click();
    await expect(art.locator('body')).toHaveAttribute('data-touched', 'yes');
    const dir = '/private/tmp/augmentrart-s8-12-evidence';
    await fs.mkdir(dir, { recursive: true });
    await page.screenshot({ path: path.join(dir, info.project.name + '-overlay.png') });
    await page.getByRole('button', { name: 'Close artwork' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(room).toHaveAttribute('style', before!);
    await page.getByRole('button', { name: 'Open artwork full view' }).click();
    await art.locator('canvas').click();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(room).toHaveAttribute('style', before!);
  });
});

test('gallery direction movement walk', async ({ page }, info) => {
  const email = process.env.E2E_CLERK_USER_EMAIL;
  test.skip(!email || !process.env.VITE_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY, 'Clerk test sign-in is required.');
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: email! });
  await page.route('**/api/pieces/tidal-orbit', async route => {
    const response = await route.fetch();
    const data = await response.json();
    Object.assign(data.piece.version, {
      htmlCode: '<div id="augmentrart-settings" data-piece-kind="2d" hidden></div><main>Gallery art</main>',
      cssCode: '',
      generatedCode: `document.querySelector('main').addEventListener('click', e => {
        const r = e.currentTarget.getBoundingClientRect();
        document.body.dataset.click = [Math.round(e.clientX-r.left), Math.round(e.clientY-r.top)].join(',');
      });`,
    });
    await route.fulfill({ json: data });
  });
  await page.goto('/piece/tidal-orbit');
  await page.getByRole('link', { name: 'VR', exact: true }).click();
  const gallery = page.locator('.immersive-gallery');
  const room = gallery.locator('.gallery-room');
  const reset = page.getByRole('button', { name: 'Reset view' });
  const initial = await room.getAttribute('style');
  for (const [label, key, translation] of [
    ['Up', 'ArrowUp', /translate3d\(0px, 0px, 12px\)/],
    ['Down', 'ArrowDown', /translate3d\(0px, 0px, -12px\)/],
    ['Left', 'ArrowLeft', /translate3d\(12px, 0px, 0px\)/],
    ['Right', 'ArrowRight', /translate3d\(-12px, 0px, 0px\)/],
  ] as const) {
    const button = page.getByRole('button', { name: 'Move ' + label });
    if (info.project.name === 'phone') await button.tap(); else await button.click();
    await expect(room).toHaveAttribute('style', translation);
    await expect(room).toHaveAttribute('style', /rotateX\(0deg\) rotateY\(0deg\)/);
    await reset.click();
    await expect(room).toHaveAttribute('style', initial!);
    await gallery.focus();
    await page.keyboard.press(key);
    await expect(room).not.toHaveAttribute('style', initial!);
    await expect(room).toHaveAttribute('style', /rotateX\(0deg\) rotateY\(0deg\)/);
    await reset.click();
  }
  const bounds = await gallery.boundingBox();
  if (!bounds) throw new Error('Gallery is missing');
  await page.mouse.move(bounds.x + 12, bounds.y + 30);
  await page.mouse.down();
  await page.mouse.move(bounds.x + 42, bounds.y + 45);
  await page.mouse.up();
  await expect(room).not.toHaveAttribute('style', initial!);
  await gallery.focus();
  await page.keyboard.press('ArrowUp');
  await expect(room).toHaveAttribute('style', /rotateX\(2.6999999999999997deg\)|rotateX\(2.7deg\)/);
  await reset.click();
  await expect(room).toHaveAttribute('style', initial!);
  const art = await gallery.locator('.gallery-open').boundingBox();
  const controls = await gallery.locator('.direction-buttons').boundingBox();
  if (!art || !controls) throw new Error('Gallery controls are missing');
  expect(art.y + art.height).toBeLessThanOrEqual(controls.y);
  await page.getByRole('button', { name: 'Open artwork full view' }).click();
  const main = page.frameLocator('.gallery-overlay iframe').locator('main');
  await main.click({ position: { x: 12, y: 12 } });
  await expect(page.frameLocator('.gallery-overlay iframe').locator('body')).toHaveAttribute('data-click', '12,12');
  await page.getByRole('button', { name: 'Close artwork' }).click();
  await expect(page.getByRole('dialog', { name: 'Artwork full view' })).toHaveCount(0);
});
