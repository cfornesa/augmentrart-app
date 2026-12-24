import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Pool } from 'pg';
import { expect, test, type Page } from '@playwright/test';
import { clerk } from '@clerk/testing/playwright';
import { cubeGlbBytes, pngBytes, textBytes } from '../fixtures/uploadBytes.js';

function isLocalBaseUrl(value: string) {
  try {
    const host = new URL(value).hostname.replace(/^\[|\]$/g, '');
    return host === 'localhost' || host === '::1' || /^127(?:\.\d{1,3}){3}$/.test(host);
  } catch { return false; }
}

const nonLocalBaseUrl = Boolean(process.env.E2E_BASE_URL && !isLocalBaseUrl(process.env.E2E_BASE_URL));
const missing = [
  ['VITE_CLERK_PUBLISHABLE_KEY', process.env.VITE_CLERK_PUBLISHABLE_KEY],
  ['CLERK_SECRET_KEY', process.env.CLERK_SECRET_KEY],
  ['E2E_CLERK_USER_EMAIL', process.env.E2E_CLERK_USER_EMAIL],
].filter(([, value]) => !value).map(([name]) => name);
const localDatabase = Boolean(process.env.DATABASE_URL && isLocalBaseUrl(process.env.DATABASE_URL));
const reason = !localDatabase ? 'A local disposable database is required for upload writes.' : nonLocalBaseUrl
  ? 'E2E_BASE_URL points to a non-local host; signed-in specs run only against the local app.'
  : missing.length ? `Missing ${missing.join(', ')}; signed-in specs require the configured test user.` : undefined;
if (reason) console.warn(`[e2e uploads] Signed-in flow skipped: ${reason}`);
test.skip(Boolean(reason), reason ?? 'Signed-in flow unavailable.');

async function bearerHeader(page: Page) {
  const pending = page.waitForRequest((request) => request.url().endsWith('/api/me') && Boolean(request.headers().authorization));
  await page.goto('/account');
  return (await pending).headers().authorization!;
}

async function makePiece(page: Page) {
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'New piece' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
  await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
  return new URL(page.url()).pathname.split('/').filter(Boolean).at(-1)!;
}

async function upload(page: Page, role: 'image' | 'model', name: string, buffer: Buffer) {
  await page.goto('/workspace/uploads');
  await page.getByLabel(role === 'image' ? 'Picture (PNG, JPEG, GIF or WebP)' : '3D model (GLB or glTF)').check();
  await page.locator('#uploads-file').setInputFiles({ name, mimeType: 'application/octet-stream', buffer });
  await page.getByRole('button', { name: 'Upload' }).click();
  await expect(page.getByRole('status')).toContainText('Uploaded.');
  const row = page.locator('.uploads__row').filter({ has: page.getByText(name, { exact: true }) });
  await expect(row).toBeVisible();
  const response = await page.request.get('/api/uploads?' + new URLSearchParams({ q: name }), { headers: { Authorization: await bearerHeader(page) } });
  const body = await response.json() as { files: Array<{ id: string; name: string }> };
  const id = body.files.find((file) => file.name === name)!.id;
  const authorization = await bearerHeader(page);
  const confirmed = await page.request.post(`/api/uploads/${id}/details`, {
    headers: { Authorization: authorization }, data: { title: name, description: '', altText: name },
  });
  expect(confirmed.status()).toBe(200);
  return id;
}

async function addFile(page: Page, role: 'image' | 'model', name: string) {
  await page.getByRole('button', { name: 'Add media' }).click();
  await page.getByRole('button', { name: `Add ${name}` }).click();
  await expect(page.getByText('What is it for?')).toBeVisible();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Saved as version');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
}

async function publish(page: Page, slug: string) {
  await page.goto(`/workspace/piece/${encodeURIComponent(slug)}/publish`);
  await page.getByRole('button', { name: 'Publish without a description' }).click();
  await expect(page.getByRole('status')).toContainText('Published.');
}

test('uploads, attaches, publishes, protects, and soft-deletes pictures, models, and pieces', async ({ page, request }) => {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const authorization = await bearerHeader(page);
  const pieceSlugs: string[] = [];
  const fileIds: string[] = [];
  let otherFileId: string | undefined;
  let otherFilePool: Pool | undefined;
  let otherObjectName: string | undefined;

  try {
    const pictureName = `e2e-picture-${randomBytes(4).toString('hex')}.png`;
    const modelName = `e2e-model-${randomBytes(4).toString('hex')}.glb`;
    const pictureId = await upload(page, 'image', pictureName, Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aXcAAAAASUVORK5CYII=', 'base64',
    ));
    fileIds.push(pictureId);
    const modelId = await upload(page, 'model', modelName, cubeGlbBytes());
    fileIds.push(modelId);

    await page.goto('/workspace/uploads');
    await page.getByLabel('Picture (PNG, JPEG, GIF or WebP)').check();
    await page.locator('#uploads-file').setInputFiles({ name: 'wrong.svg', mimeType: 'image/svg+xml', buffer: textBytes() });
    await page.getByRole('button', { name: 'Upload' }).click();
    await expect(page.getByRole('alert')).toContainText('Choose a PNG, JPEG, GIF or WebP picture.');
    await expect(page.getByText('wrong.svg', { exact: true })).toHaveCount(0);

    await page.locator('#uploads-file').setInputFiles({ name: 'model.png', mimeType: 'image/png', buffer: cubeGlbBytes() });
    await page.getByRole('button', { name: 'Upload' }).click();
    await expect(page.getByRole('alert')).toContainText('That file does not match your choice.');

    await page.locator('#uploads-file').setInputFiles({ name: 'too-large.png', mimeType: 'image/png', buffer: pngBytes(10 * 1024 * 1024 + 1) });
    await page.getByRole('button', { name: 'Upload' }).click();
    await expect(page.getByRole('alert')).toContainText('larger than 10 MB');
    await expect(page.getByText('too-large.png', { exact: true })).toHaveCount(0);

    // A seed artist file row provides a genuine different owner without a second Clerk session.
    otherFilePool = new Pool({ connectionString: process.env.DATABASE_URL });
    const seed = await otherFilePool.query<{ id: number }>("SELECT id FROM artists WHERE slug = 'mira-sol'");
    const seedArtistId = seed.rows[0]!.id;
    otherFileId = randomBytes(16).toString('hex');
    otherObjectName = `uploads/${seedArtistId}/${otherFileId}.png`;
    const objectPath = path.resolve(process.env.FILE_STORE_DIR!, otherObjectName);
    await mkdir(path.dirname(objectPath), { recursive: true });
    await writeFile(objectPath, pngBytes());
    await otherFilePool.query(
      `INSERT INTO files (id, artist_id, object_name, role, content_type, size_bytes, original_name)
       VALUES ($1, $2, $3, 'image', 'image/png', $4, 'other-artist.png')`,
      [otherFileId, seedArtistId, otherObjectName, pngBytes().length],
    );
    const otherDelete = await request.delete(`/api/uploads/${otherFileId}`, { headers: { Authorization: authorization } });
    expect(otherDelete.status(), 'deleting a seed artist-owned file must answer 404').toBe(404);

    const picturePiece = await makePiece(page);
    pieceSlugs.push(picturePiece);
    await addFile(page, 'image', pictureName);
    const previewImage = page.frameLocator('iframe[title$=" preview"]').locator(`img[src*="/files/${pictureId}"]`);
    await expect(previewImage).toBeVisible();
    const imageUrl = await previewImage.evaluate((image: HTMLImageElement) => image.src);
    const imageResponse = await request.get(imageUrl);
    expect(imageResponse.status(), 'preview file response').toBe(200);
    expect(imageResponse.headers()['content-type']).toContain('image/png');
    await expect.poll(() => previewImage.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    const foreignUrl = `https://elsewhere.test/?x=/files/${pictureId}`;
    await page.route('https://elsewhere.test/**', route => route.abort());
    await page.getByLabel('HTML code').fill(`<img src="/files/${pictureId}"><img src="${foreignUrl}">`);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('status')).toContainText('Saved as version');
    await expect.poll(() => page.locator('iframe[title$=" preview"]').getAttribute('srcdoc')).toContain(`src="${foreignUrl}"`);
    const previewDoc = await page.locator('iframe[title$=" preview"]').getAttribute('srcdoc');
    expect(previewDoc).toContain(`/files/${pictureId}?access=`);
    expect(previewDoc).toContain(`src="${foreignUrl}"`);
    expect(previewDoc).not.toContain(`${foreignUrl}?access=`);
    const privatePicture = await request.get(`/files/${pictureId}`);
    expect(privatePicture.status(), 'an unpublished piece file must remain private').toBe(404);
    await publish(page, picturePiece);
    const download = await request.get(`/api/download/pieces/${picturePiece}`, { headers: { Authorization: authorization } });
    expect(download.ok()).toBeTruthy();
    const { unzipSync, strFromU8 } = await import('fflate');
    const zip = unzipSync(await download.body());
    expect(zip['assets/media/' + pictureId + '.png']).toBeDefined();
    expect(strFromU8(zip[picturePiece + '.html']!)).toContain(foreignUrl);
    expect((await request.get(`/files/${pictureId}`)).status()).toBe(200);
    await page.goto(`/workspace/piece/${encodeURIComponent(picturePiece)}/publish`);
    await page.getByRole('button', { name: 'Unpublish' }).click();
    await expect(page.getByRole('status')).toContainText('Back to drafts.');
    expect((await request.get(`/files/${pictureId}`)).status()).toBe(404);
    await publish(page, picturePiece);
    await page.goto(`/piece/${encodeURIComponent(picturePiece)}`);
    const publishedFrame = page.locator('iframe.piece-frame');
    await expect(publishedFrame).toBeVisible();
    const publishedDoc = await publishedFrame.getAttribute('srcdoc');
    expect(publishedDoc).toContain(`src="/files/${pictureId}"`);
    expect(publishedDoc).toContain(`src="${foreignUrl}"`);
    expect(publishedDoc).not.toContain('access=');

    const modelPiece = await makePiece(page);
    pieceSlugs.push(modelPiece);
    await addFile(page, 'model', modelName);
    expect((await request.get(`/files/${modelId}`)).status(), 'an unpublished model file must remain private').toBe(404);
    await publish(page, modelPiece);
    expect((await request.get(`/files/${modelId}`)).status()).toBe(200);
    await clerk.signOut({ page });
    await page.goto(`/piece/${encodeURIComponent(picturePiece)}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.goto(`/piece/${encodeURIComponent(modelPiece)}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.goto(`/piece/${encodeURIComponent(modelPiece)}`);

    for (const slug of pieceSlugs) {
      const deleted = await request.delete(`/api/workspace/pieces/${encodeURIComponent(slug)}`, { headers: { Authorization: authorization } });
      expect([200, 204]).toContain(deleted.status());
    }
    for (const id of fileIds) {
      const deleted = await request.delete(`/api/uploads/${id}`, { headers: { Authorization: authorization } });
      expect(deleted.status()).toBe(204);
    }
    await expect.poll(async () => (await request.get(`/files/${pictureId}`)).status()).toBe(404);
    await expect.poll(async () => (await request.get(`/files/${modelId}`)).status()).toBe(404);
  } finally {
    for (const slug of pieceSlugs) await request.delete(`/api/workspace/pieces/${encodeURIComponent(slug)}`, { headers: { Authorization: authorization } }).catch(() => {});
    for (const id of fileIds) await request.delete(`/api/uploads/${id}`, { headers: { Authorization: authorization } }).catch(() => {});
    if (otherFilePool && otherFileId) {
      await otherFilePool.query('UPDATE files SET deleted_at = NOW() WHERE id = $1', [otherFileId]).catch(() => {});
      await otherFilePool.end();
    }
  }
});

test('a published piece serves replaced media and the previous bytes after restore', async ({ page, request }) => {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const name = `replace-proof-${randomBytes(5).toString('hex')}.png`;
  const id = await upload(page, 'image', name, pngBytes());
  const slug = await makePiece(page);
  await addFile(page, 'image', name);
  await publish(page, slug);
  const authorization = await bearerHeader(page);
  const address = `/files/${id}`;
  const before = await request.get(address);
  expect(before.status()).toBe(200);
  const replacement = Buffer.concat([pngBytes(), Buffer.from('replacement')]);
  const replaced = await request.put(`/api/uploads/${id}/content?name=replacement.png`, { headers: { Authorization: authorization, 'Content-Type': 'application/octet-stream' }, data: replacement });
  expect(replaced.status()).toBe(200);
  expect((await request.get(address)).body()).toEqual(replacement);
  const restored = await request.post(`/api/uploads/${id}/restore`, { headers: { Authorization: authorization } });
  expect(restored.status()).toBe(200);
  expect((await request.get(address)).body()).toEqual(await before.body());
});

test('media library pages, filters and restores its address with keyboard controls', async ({ page }) => {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const authorization = await bearerHeader(page);
  const me = await page.request.get('/api/me', { headers: { Authorization: authorization } });
  const { artist } = await me.json() as { artist: { slug: string } };
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const prefix = `library-${randomBytes(6).toString('hex')}`;
  try {
    const owner = await pool.query<{ id: number }>('SELECT id FROM artists WHERE slug = $1', [artist.slug]);
    await pool.query(`INSERT INTO files (id, artist_id, object_name, role, content_type, size_bytes, original_name, title, alt_text, confirmed_at, created_at)
      SELECT md5($1::text || ':' || n), $2, 'uploads/library-test/' || $1::text || '/' || n, 'image', 'image/png', n,
        $1::text || '-' || n, $1::text || '-' || n, 'alt ' || n,
        CASE WHEN n % 2 = 0 THEN NOW() ELSE NULL END, NOW() + n * interval '1 second'
      FROM generate_series(1, 501) n`, [prefix, owner.rows[0]!.id]);
    await page.route('**/files/**', route => route.fulfill({ contentType: 'image/png', body: pngBytes() }));
    await page.goto(`/workspace/uploads?q=${prefix}`);
    await expect(page.getByText('501 files', { exact: true })).toBeVisible();
    await expect(page.locator('.uploads__row')).toHaveCount(24);
    await page.getByRole('button', { name: 'Next' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Page 2 of 21')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
    await expect(page).toHaveURL(/offset=24/);
    await page.getByRole('button', { name: 'List', exact: true }).click();
    await expect(page).toHaveURL(/view=list/);
    await page.reload();
    await expect(page.getByRole('button', { name: 'List', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Page 2 of 21')).toBeVisible();
    await page.getByLabel('State', { exact: true }).selectOption('draft');
    await expect(page.getByText('251 files', { exact: true })).toBeVisible();
    await page.getByLabel('Kind', { exact: true }).selectOption('audio');
    await expect(page.getByText('No files match these choices.')).toBeVisible();
    await page.getByLabel('Kind', { exact: true }).selectOption('');
    await page.getByLabel('State', { exact: true }).selectOption('');
    await page.getByLabel('Sort by').selectOption('size');
    await expect(page.locator('.uploads__row').first()).toContainText(`${prefix}-501`);
    await page.getByLabel('Search files').fill(`${prefix}-1`);
    await expect(page.getByText('Draft: needs title and alt text').first()).toBeVisible();
    await page.getByLabel('Search files').focus();
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('Sort by')).toBeFocused();
  } finally { await pool.end(); }
});

test('double presses send one replace and one restore request', async ({ page }) => {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const name = `double-action-${randomBytes(5).toString('hex')}.png`;
  await upload(page, 'image', name, pngBytes());
  const row = page.locator('.uploads__row').filter({ has: page.getByText(name, { exact: true }) });
  let replaceCalls = 0;
  await page.route('**/api/uploads/*/content*', async route => {
    replaceCalls++;
    await new Promise(resolve => setTimeout(resolve, 300));
    await route.continue();
  });
  await row.getByRole('button', { name: 'Replace file' }).first().click();
  await row.locator('input[type=file]').setInputFiles({ name: 'replacement.png', mimeType: 'image/png', buffer: pngBytes() });
  await row.getByRole('button', { name: 'Replace file' }).last().dblclick();
  await expect(page.getByRole('status')).toContainText('File replaced');
  expect(replaceCalls).toBe(1);

  let restoreCalls = 0;
  await page.route('**/api/uploads/*/restore', async route => {
    restoreCalls++;
    await new Promise(resolve => setTimeout(resolve, 300));
    await route.continue();
  });
  await row.getByRole('button', { name: 'Restore previous file' }).click();
  await row.getByRole('button', { name: 'Restore previous file', exact: true }).last().dblclick();
  await expect(page.getByRole('status')).toContainText('Previous file restored');
  expect(restoreCalls).toBe(1);
});

test('duplicate warning clears when the selected file or kind changes', async ({ page }) => {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  await page.goto('/workspace/uploads');
  const posts: string[] = [];
  await page.route('**/api/uploads?**', async route => {
    if (route.request().method() !== 'POST') return route.continue();
    posts.push(route.request().url());
    await route.fulfill({ status: 409, json: { error: 'possible_duplicate' } });
  });
  await page.getByLabel('Picture (PNG, JPEG, GIF or WebP)').check();
  const input = page.locator('#uploads-file');
  await input.setInputFiles({ name: 'first.png', mimeType: 'image/png', buffer: pngBytes() });
  await page.getByRole('button', { name: 'Upload', exact: true }).click();
  await expect(page.getByText('A possible duplicate upload was found.')).toBeVisible();
  await input.setInputFiles({ name: 'second.png', mimeType: 'image/png', buffer: pngBytes() });
  await expect(page.getByRole('button', { name: 'Upload anyway?' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Upload', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Upload anyway?' })).toBeVisible();
  await page.getByLabel('Audio (MP3, WAV or Ogg)').check();
  await expect(page.getByRole('button', { name: 'Upload anyway?' })).toHaveCount(0);
  expect(posts).toHaveLength(2);
  expect(posts.every(url => !url.includes('again=1'))).toBe(true);
});
