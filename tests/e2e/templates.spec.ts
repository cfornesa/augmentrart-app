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
if (reason) console.warn(`[e2e templates] Signed-in flows skipped: ${reason}`);
test.skip(Boolean(reason), reason ?? 'Signed-in flow unavailable.');

async function bearerHeader(page: import('@playwright/test').Page) {
  const pending = page.waitForRequest((request) => request.url().endsWith('/api/me') && Boolean(request.headers().authorization));
  await page.goto('/account');
  return (await pending).headers().authorization!;
}

for (const [id, label, library] of [
  ['threejs', 'Three.js', 'three@0.160.1'], ['aframe', 'A-Frame', 'aframe@1.7.1'], ['svg', 'SVG', undefined], ['p5', 'p5.js', 'p5@1.11.11'], ['c2', 'c2.js', 'c2.js@1.0.10'],
] as const) {
  test(`${label} template runs in editor and on its public page`, async ({ page }) => {
    let networkFailure: string | undefined;
    if (library) page.on('requestfailed', (request) => { if (request.url().includes(library)) networkFailure = request.failure()?.errorText ?? 'request failed'; });
    await page.goto('/');
    await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
    const authHeader = await bearerHeader(page);
    await page.goto('/workspace');
    await page.getByRole('button', { name: 'New piece' }).click();
    await page.getByRole('dialog').getByRole('button', { name: new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).click();
    await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
    const slug = new URL(page.url()).pathname.split('/').filter(Boolean).at(-1)!;
    try {
      await expect(page.getByLabel('HTML code')).not.toHaveValue('');
      await expect(page.locator('.editor-preview__error')).toHaveCount(0);
      const globalName = { threejs: 'THREE', aframe: 'AFRAME', p5: 'p5', c2: 'c2', svg: '' }[id];
      async function expectLibrary(frame: string) {
        const root = page.frameLocator(frame).locator('html');
        await expect(root).toBeAttached();
        if (globalName) await expect.poll(() => root.evaluate((element, name) => Boolean((element.ownerDocument.defaultView as unknown as Record<string, unknown>)[name]), globalName), { timeout: 15000 }).toBe(true);
      }
      await expectLibrary('iframe[title$=" preview"]');
      await page.getByRole('link', { name: 'Publish…' }).click();
      await page.getByRole('button', { name: 'Publish without a description' }).click();
      await expect(page.getByRole('status')).toContainText('Published.');
      await page.getByRole('status').getByRole('link', { name: 'See it in the universe' }).click();
      await expect(page.locator('.piece-frame')).toBeVisible();
      await expect(page.locator('.piece-frame-error')).toHaveCount(0);
      await expectLibrary('.piece-frame');
      await page.goto(`/embed/${encodeURIComponent(slug)}`);
      await expectLibrary('.piece-frame');
      await expect(page.locator('.piece-frame-error')).toHaveCount(0);
      if (networkFailure) throw new Error(`Template requires network access to ${library}; external library request failed: ${networkFailure}`);
    } catch (error) {
      if (networkFailure) throw new Error(`Template requires network access to ${library}; external library request failed: ${networkFailure}`);
      throw error;
    } finally {
      await page.request.delete(`/api/workspace/pieces/${encodeURIComponent(slug)}`, { headers: { Authorization: authHeader } }).catch(() => {});
    }
  });
}
