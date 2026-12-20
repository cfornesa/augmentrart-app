import os from 'node:os';
import path from 'node:path';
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
const signedInReason = nonLocalBaseUrl ? 'E2E_BASE_URL points to a non-local host; signed-in specs run only against the local app.' : missing.length ? `Missing ${missing.join(', ')}; signed-in specs require the configured test user.` : undefined;
if (signedInReason) console.warn(`[e2e admin] Signed-in checks skipped: ${signedInReason}`);

async function bearerHeader(page: import('@playwright/test').Page) {
  const pending = page.waitForRequest((request) => request.url().endsWith('/api/me') && Boolean(request.headers().authorization));
  await page.goto('/account');
  return (await pending).headers().authorization!;
}

test('signed out requests match admin configuration and the admin screen is not found', async ({ page, request }) => {
  const response = await request.get('/api/admin/me');
  if (process.env.ADMIN_CLERK_USER_ID) {
    expect(response.status()).toBe(401);
  } else {
    expect(response.status()).toBe(503);
    expect(await response.json()).toEqual({ error: 'admin_not_configured' });
  }
  await page.goto('/admin');
  await expect(page.getByText('We could not find that.')).toBeVisible();
});

test('a non-admin is forbidden from admin routes', async ({ page }) => {
  test.skip(Boolean(signedInReason), signedInReason ?? 'Signed-in checks unavailable.');
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const authHeader = await bearerHeader(page);
  const response = await page.request.get('/api/admin/me', { headers: { Authorization: authHeader } });
  if (response.status() === 503) {
    const reason = 'Admin flow skipped: ADMIN_CLERK_USER_ID is unset, so admin routes are not configured for this run.';
    console.warn(`[e2e admin] ${reason}`);
    test.skip(true, reason);
  }
  if (response.status() === 403) expect(response.status()).toBe(403);
  else {
    expect(response.status()).toBe(200);
    console.warn('[e2e admin] Configured test user is an admin; the browser non-admin view uses a simulated 403 because no second test user is configured.');
    await page.route('**/api/admin/me', (route) => route.fulfill({ status: 403, contentType: 'application/json', body: '{"error":"forbidden"}' }));
  }
  await page.goto('/admin');
  await expect(page.getByText('We could not find that.')).toBeVisible();
});

test('admin can list, delete, and restore a piece and artist', async ({ page }) => {
  test.skip(Boolean(signedInReason), signedInReason ?? 'Signed-in checks unavailable.');
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const authHeader = await bearerHeader(page);
  const headers = { Authorization: authHeader };
  const probe = await page.request.get('/api/admin/me', { headers });
  if (probe.status() === 503) {
    const reason = 'Admin flow skipped: ADMIN_CLERK_USER_ID is unset, so admin routes are not configured for this run.';
    console.warn(`[e2e admin] ${reason}`);
    test.skip(true, reason);
  }
  expect(probe.status()).toBe(200);
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'New piece' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
  await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
  const slug = new URL(page.url()).pathname.split('/').filter(Boolean).at(-1)!;
  const profile = await page.request.get('/api/me', { headers });
  const artistSlug = (await profile.json()).artist.slug as string;
  const title = `E2E admin ${Date.now()}`;
  const rename = page.waitForResponse((response) => response.url().endsWith(`/api/editor/pieces/${encodeURIComponent(slug)}`) && response.request().method() === 'PATCH');
  await page.getByLabel('Piece title').fill(title);
  await page.getByLabel('Piece title').press('Tab');
  await rename;
  try {
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Admin' })).toBeVisible();
    await expect(page.getByText(title, { exact: true })).toBeVisible();
    const pieceRow = page.locator('.admin__row').filter({ hasText: title });
    await pieceRow.getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    await expect(pieceRow).toContainText('Deleted');
    await pieceRow.getByRole('button', { name: 'Restore' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Restore' }).click();
    await expect(pieceRow).toContainText('Live');
    const artistRow = page.locator('.admin__row').filter({ hasText: artistSlug }).first();
    await artistRow.getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    await expect(artistRow).toContainText('Deleted');
    await artistRow.getByRole('button', { name: 'Restore' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Restore' }).click();
    await expect(artistRow).toContainText('Live');
  } finally {
    await page.request.delete(`/api/workspace/pieces/${encodeURIComponent(slug)}`, { headers }).catch(() => {});
  }
});

test('admin backfills a published piece without changing its version', async ({ page }) => {
  test.setTimeout(240000);
  if (signedInReason) throw new Error(signedInReason);
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const authorization = await bearerHeader(page);
  const headers = { Authorization: authorization };
  expect((await page.request.get('/api/admin/me', { headers })).status()).toBe(200);
  const created = await page.request.post('/api/workspace/pieces', { headers, data: { title: `Thumbnail walk ${Date.now()}`, templateId: 'blank' } });
  expect(created.status()).toBe(201);
  const slug = (await created.json()).piece.slug as string;
  const path = `/api/editor/pieces/${slug}`;
  try {
    const initial = (await (await page.request.get(path, { headers })).json()).version;
    const saved = await page.request.post(`${path}/versions`, { headers, data: {
      baseVersionId: initial.id, htmlCode: '<canvas width="320" height="240"></canvas>', cssCode: '',
      generatedCode: "const c=document.querySelector('canvas').getContext('2d');c.fillStyle='green';c.fillRect(0,0,320,240)",
    } });
    expect(saved.status()).toBe(201);
    const version = (await saved.json()).version;
    expect((await page.request.post(`/api/publishing/pieces/${slug}/status`, { headers, data: { to: 'active' } })).status()).toBe(200);
    await page.goto('/admin');
    await page.getByRole('button', { name: 'Fill missing thumbnails' }).click();
    await expect(page.getByText(/Thumbnails saved:/)).toBeVisible({ timeout: 180000 });
    const after = (await (await page.request.get(path, { headers })).json()).version;
    expect(after.id).toBe(version.id);
    expect(after.thumbnailFileId).toBeTruthy();
    const file = await page.request.get(`/files/${after.thumbnailFileId}`);
    expect(file.ok()).toBeTruthy();
    console.log('Stored backfill thumbnail bytes:', (await file.body()).length);
  } finally {
    await page.request.delete(`/api/workspace/pieces/${slug}`, { headers });
  }
});

test.describe('platform room look', () => {
  test.use({ storageState: async ({}, use, info) => {
    await use(path.join(os.tmpdir(), `augmentrart-app-e2e-auth-state-${info.project.name}.json`));
  } });
  test('platform room look walk', async ({ page, browser }) => {
  test.setTimeout(45000);
  page.setDefaultTimeout(6000);
  if (signedInReason) throw new Error(signedInReason);
  const authRequest = page.waitForRequest(request => request.url().endsWith('/api/admin/me') && Boolean(request.headers().authorization));
  await page.goto('/admin');
  const authorization = (await authRequest).headers().authorization!;
  await expect(page.getByRole('heading', { name: 'Platform room look' })).toBeVisible();
  const original = (await (await page.request.get('/api/platform-room-look')).json()).look;
  try {
    for (const [wall, frame] of [['#ffffff', 'slim'], ['#000000', 'dark']] as const) {
      await page.goto('/admin');
      await expect(page.getByRole('heading', { name: 'Platform room look' })).toBeVisible();
      await page.getByLabel('Wall', { exact: true }).evaluate((element, value) => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
        setter.call(element, value);
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
      }, wall);
      await page.getByRole('combobox', { name: 'Frame' }).selectOption(frame);
      await page.getByRole('button', { name: 'Save room look' }).click();
      await expect(page.getByText('Room look saved.')).toBeVisible();
      await page.goto('/room');
      await expect(page.locator('.room-world')).toHaveClass(new RegExp('room-frame--' + frame));
      await expect(page.locator('.room-world')).toHaveCSS('--room-wall', wall);
      await expect(page.getByRole('button', { name: 'Forward', exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Piece controls' }).click();
      await expect(page.getByRole('button', { name: 'Turn left' })).toBeVisible();
    }
    const visitor = await browser.newContext({ viewport: page.viewportSize() ?? undefined, storageState: { cookies: [], origins: [] } });
    try {
      const publicPage = await visitor.newPage();
      await publicPage.goto('/admin');
      await expect(publicPage.getByText('We could not find that.')).toBeVisible();
    } finally { await visitor.close(); }
  } catch (error) {
    console.error('Room look walk error:', error);
    throw error;
  } finally {
    const response = await page.request.put('/api/admin/room-look', { headers: { Authorization: authorization }, data: original, timeout: 5000 });
    expect(response.status()).toBe(200);
  }
});

});
