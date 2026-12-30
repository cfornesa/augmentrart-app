import { expect, test } from '@playwright/test';
import { clerk } from '@clerk/testing/playwright';

function isLocalBaseUrl(value: string) {
  try { const host = new URL(value).hostname.replace(/^\[|\]$/g, ''); return host === 'localhost' || host === '::1' || /^127(?:\.\d{1,3}){3}$/.test(host); }
  catch { return false; }
}
const nonLocalBaseUrl = Boolean(process.env.E2E_BASE_URL && !isLocalBaseUrl(process.env.E2E_BASE_URL));
const missing = [
  ['VITE_CLERK_PUBLISHABLE_KEY', process.env.VITE_CLERK_PUBLISHABLE_KEY],
  ['CLERK_SECRET_KEY', process.env.CLERK_SECRET_KEY],
  ['E2E_CLERK_USER_EMAIL', process.env.E2E_CLERK_USER_EMAIL],
].filter(([, value]) => !value).map(([name]) => name);
const reason = nonLocalBaseUrl ? 'E2E_BASE_URL points to a non-local host; signed-in specs run only against the local app.' : missing.length ? `Missing ${missing.join(', ')}; signed-in specs require the configured test user.` : undefined;
if (reason) console.warn(`[e2e editor] Signed-in flow skipped: ${reason}`);
test.skip(Boolean(reason), reason ?? 'Signed-in flow unavailable.');

async function bearerHeader(page: import('@playwright/test').Page) {
  const pending = page.waitForRequest((request) => request.url().endsWith('/api/me') && Boolean(request.headers().authorization));
  await page.goto('/account');
  return (await pending).headers().authorization!;
}

test('edit, save, undo, restore, and reject a stale save', async ({ page, context }) => {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const authHeader = await bearerHeader(page);
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'New piece' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
  await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
  const editorUrl = page.url();
  const slug = new URL(editorUrl).pathname.split('/').filter(Boolean).at(-1)!;
  const duplicateTitle = `Duplicate title ${Date.now()}`;
  const duplicateDraft = await page.request.post('/api/workspace/pieces', { headers: { Authorization: authHeader }, data: { title: duplicateTitle } });
  expect(duplicateDraft.ok()).toBeTruthy();
  const duplicateSlug = ((await duplicateDraft.json()) as { piece: { slug: string } }).piece.slug;
  const originalTitle = await page.getByLabel('Piece title').inputValue();
  const html = page.getByLabel('HTML code');
  try {
    await page.getByLabel('Piece title').fill(duplicateTitle);
    await page.getByLabel('Piece title').press('Tab');
    await expect(page.getByRole('alert')).toHaveText(`You already have a piece called ${duplicateTitle}. Choose another title.`);
    await page.getByLabel('Piece title').fill(originalTitle);
    await page.getByLabel('Piece title').press('Tab');
    await html.fill('<h1>First browser version</h1>');
    await expect(page.frameLocator('iframe').getByRole('heading', { name: 'First browser version' })).toBeVisible();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('status')).toContainText('Saved as version');
    await page.reload();
    await expect(page.frameLocator('iframe').getByRole('heading', { name: 'First browser version' })).toBeVisible();
    const staleBaseVersion = (await (await page.request.get(`/api/editor/pieces/${encodeURIComponent(slug)}`, { headers: { Authorization: authHeader } })).json()).version.id as number;
    await html.fill('<h1>Newer version from another page</h1>');
    await page.getByRole('button', { name: 'Save' }).click();
    const second = await context.newPage();
    await second.goto('/');
    const staleResult = await second.evaluate(async ({ slug, authorization, baseVersionId }) => {
      const response = await fetch(`/api/editor/pieces/${encodeURIComponent(slug)}/versions`, {
        method: 'POST',
        headers: { Authorization: authorization, 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseVersionId, htmlCode: '<h1>Stale version</h1>', cssCode: '', generatedCode: '' }),
      });
      return { status: response.status, payload: await response.json() };
    }, { slug, authorization: authHeader, baseVersionId: staleBaseVersion });
    expect(staleResult.status).toBe(409);
    expect(staleResult.payload.error).toBe('stale');
    await second.close();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('button', { name: 'Undo' })).toBeEnabled();
    await expect(page.frameLocator('iframe').getByRole('heading', { name: 'First browser version' })).toBeVisible();
    await page.getByRole('listitem').filter({ hasText: 'Version 3' }).getByRole('button', { name: 'Restore' }).click();
    await expect(page.getByRole('status')).toContainText('Restored as version');
    await expect(page.frameLocator('iframe').getByRole('heading', { name: 'Newer version from another page' })).toBeVisible();
    await page.getByRole('tab', { name: 'JS' }).click();
    await page.getByLabel('JS code').fill('throw new Error("broken preview")');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('alert').getByText('This piece could not run.')).toBeVisible();
    await page.getByRole('alert').getByRole('button', { name: 'Undo' }).click();
    await expect(page.frameLocator('iframe').getByRole('heading', { name: 'Newer version from another page' })).toBeVisible();
  } finally {
    await page.request.delete(`/api/workspace/pieces/${encodeURIComponent(duplicateSlug)}`, { headers: { Authorization: authHeader } }).catch(() => {});
    await page.request.delete(`/api/workspace/pieces/${encodeURIComponent(slug)}`, { headers: { Authorization: authHeader } }).catch(() => {});
  }
});


test('editor and publish explain a missing artist', async ({ page }) => {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  await page.route('**/api/editor/pieces/*', route => route.fulfill({ status: 404, json: { error: 'no_artist' } }));
  await page.route('**/api/publishing/pieces/*', route => route.fulfill({ status: 404, json: { error: 'no_artist' } }));
  for (const path of ['/workspace/piece/example', '/workspace/piece/example/publish']) {
    await page.goto(path);
    await expect(page.getByText('Set up your artist page first.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to your account' })).toHaveAttribute('href', '/account');
  }
});

test('saved canvas thumbnails follow undo and restore and broken pieces keep the tile', async ({ page }) => {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const authorization = await bearerHeader(page);
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'New piece' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
  await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
  const slug = new URL(page.url()).pathname.split('/').at(-1)!;
  const headers = { Authorization: authorization };
  const read = async () => (await (await page.request.get(`/api/editor/pieces/${slug}`, { headers })).json()).version;
  try {
    await page.getByLabel('HTML code').fill('<canvas width="320" height="240"></canvas>');
    await page.getByRole('tab', { name: 'JS' }).click();
    await page.getByLabel('JS code').fill("const c=document.querySelector('canvas').getContext('2d');c.fillStyle='red';c.fillRect(0,0,320,240)");
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('img', { name: 'Current version thumbnail' })).toBeVisible({ timeout: 20000 });
    const first = await read();
    expect(first.thumbnailFileId).toBeTruthy();
    const image = await page.request.get(`/api/thumbnails/${first.id}`, { headers });
    const file = await page.request.get((await image.json()).url);
    expect(file.ok()).toBeTruthy();
    console.log('Stored editor thumbnail bytes:', (await file.body()).length);
    await page.getByLabel('What should change').selectOption({ label: 'Layout (HTML)' });
    await page.getByLabel('Describe the change').fill('Add a small change.');
    await page.getByRole('button', { name: 'Change it' }).click();
    await expect.poll(async () => { const v = await read(); return v.id !== first.id && Boolean(v.thumbnailFileId); }, { timeout: 20000 }).toBe(true);
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect.poll(async () => (await read()).id).toBe(first.id);
    await page.getByRole('tab', { name: 'JS' }).click();
    await page.getByLabel('JS code').fill("const c=document.querySelector('canvas').getContext('2d');c.fillStyle='blue';c.fillRect(0,0,320,240)");
    await page.getByRole('button', { name: 'Save' }).click();
    await expect.poll(async () => { const v = await read(); return v.id !== first.id && Boolean(v.thumbnailFileId); }, { timeout: 20000 }).toBe(true);
    const second = await read();
    expect(second.thumbnailFileId).not.toBe(first.thumbnailFileId);
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect.poll(async () => (await read()).thumbnailFileId).toBe(first.thumbnailFileId);
    await page.getByRole('listitem').filter({ hasText: `Version ${second.versionNumber}` }).getByRole('button', { name: 'Restore' }).click();
    await expect.poll(async () => (await read()).thumbnailFileId).toBe(second.thumbnailFileId);
    await page.getByLabel('JS code').fill('throw new Error("broken thumbnail")');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('This piece could not run.')).toBeVisible();
    await expect.poll(async () => { const v = await read(); return v.id !== second.id && Boolean(v.thumbnailFileId); }, { timeout: 20000 }).toBe(true);
    const broken = await (await page.request.get(`/api/editor/pieces/${slug}`, { headers })).json();
    expect(broken.version.thumbnailFileId).not.toBe(second.thumbnailFileId);
    await expect(page.getByRole('img', { name: 'Current version thumbnail' })).toBeVisible();
    const thumbnail = await (await page.request.get(`/api/thumbnails/${broken.version.id}`, { headers })).json();
    const stored = await page.request.get(thumbnail.url);
    expect(stored.ok()).toBeTruthy();
    // The broken save stores a title tile, with the piece title on a dark background.
    const titleTile = await page.evaluate((title: string) => {
      const canvas = document.createElement('canvas');
      canvas.width = 640; canvas.height = 480;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#242637'; ctx.fillRect(0, 0, 640, 480);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 32px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(title || 'Untitled', 320, 240, 560);
      return canvas.toDataURL('image/png').split(',')[1];
    }, broken.piece.title as string);
    expect((await stored.body()).equals(Buffer.from(titleTile, 'base64'))).toBe(true);
  } finally {
    await page.request.delete(`/api/workspace/pieces/${slug}`, { headers });
  }
});

test('an owner uploaded picture can be captured in the sandbox', async ({ page }) => {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const headers = { Authorization: await bearerHeader(page) };
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aH0sAAAAASUVORK5CYII=', 'base64');
  const upload = await page.request.post('/api/uploads?role=image&name=thumbnail-walk.png', {
    headers: { ...headers, 'Content-Type': 'application/octet-stream' }, data: png,
  });
  expect(upload.status()).toBe(201);
  const fileId = (await upload.json()).file.id as string;
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'New piece' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
  await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
  const slug = new URL(page.url()).pathname.split('/').at(-1)!;
  try {
    await page.getByLabel('HTML code').fill(`<img src="/files/${fileId}" width="320" height="240">`);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('img', { name: 'Current version thumbnail' })).toBeVisible({ timeout: 20000 });
  } finally {
    await page.request.delete(`/api/workspace/pieces/${slug}`, { headers });
    await page.request.delete(`/api/uploads/${fileId}`, { headers });
  }
});

test('media refusal keeps unsaved code and a confirmed model can be added after saving 3D', async ({ page }) => {
  const { cubeGlbBytes } = await import('../fixtures/uploadBytes.js');
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const authorization = await bearerHeader(page);
  const headers = { Authorization: authorization };
  const title = `Moon ${Date.now()}`;
  const upload = await page.request.post('/api/uploads?role=model&name=moon.glb', {
    headers: { ...headers, 'Content-Type': 'application/octet-stream' }, data: cubeGlbBytes(),
  });
  expect(upload.status()).toBe(201);
  const fileId = (await upload.json()).file.id as string;
  let slug = '';
  try {
    expect((await page.request.post(`/api/uploads/${fileId}/details`, { headers, data: { title, description: '', altText: 'A moon' } })).status()).toBe(200);
    await page.goto('/workspace');
    await page.getByRole('button', { name: 'New piece' }).click();
    await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
    await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
    slug = new URL(page.url()).pathname.split('/').at(-1)!;
    await page.getByLabel('HTML code').fill('<h1>Unsaved flat piece</h1>');
    await page.getByRole('button', { name: 'Add media' }).click();
    await page.getByRole('button', { name: `Add ${title}` }).click();
    await expect(page.getByRole('alert')).toContainText(`${title} is a 3D model, and this piece is 2D.`);
    await expect(page.getByLabel('HTML code')).toHaveValue('<h1>Unsaved flat piece</h1>');
    await page.getByLabel('Piece kind', { exact: true }).selectOption('3d');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Saved as version');
    await page.getByRole('button', { name: `Add ${title}` }).click();
    await page.getByLabel('What is it for?').fill('Moon surface');
    await page.getByRole('radio', { name: `Behind the piece for ${title}` }).check();
    await page.getByRole('button', { name: `Top left for ${title}` }).click();
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Saved as version');
    const saved = await (await page.request.get(`/api/editor/pieces/${slug}`, { headers })).json();
    expect(saved.version.mediaRefs).toEqual([{ fileId, intent: 'Moon surface', sortOrder: 0, placement: { layer: 'behind', x: 25, y: 25 } }]);
    expect(saved.version.htmlCode).toContain('data-media-id="' + fileId + '"');
  } finally {
    if (slug) await page.request.delete(`/api/workspace/pieces/${slug}`, { headers });
    await page.request.delete(`/api/uploads/${fileId}`, { headers });
  }
});
