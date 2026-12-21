import { expect, test, type Page } from '@playwright/test';
import { clerk } from '@clerk/testing/playwright';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

const signedInReady = Boolean(
  process.env.VITE_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY && process.env.E2E_CLERK_USER_EMAIL &&
  !process.env.E2E_BASE_URL,
);

async function expectNoChrome(page: Page) {
  await expect(page.locator('nav, header, footer, .auth-controls')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth && document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
}

// A page on another origin that holds only the given markup.
async function otherSite(markup: string) {
  const server = createServer((_request, response) => {
    response.setHeader('Content-Type', 'text/html');
    response.end(`<!doctype html><meta name="viewport" content="width=device-width"><h1>Another site</h1>${markup}`);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`, close: () => { server.closeAllConnections(); server.close(); } };
}

test('a signed-out visitor sees a published piece alone', async ({ page }, testInfo) => {
  await page.goto('/embed/tidal-orbit');
  const frame = page.locator('iframe[title="Tidal Orbit"]');
  await expect(frame).toBeVisible();
  await expect(frame).toHaveAttribute('sandbox', 'allow-scripts');
  await expect(page.getByRole('heading', { name: 'Tidal Orbit' })).toBeVisible();
  await expect(page.getByText('by Mira Sol')).toBeVisible();
  await expect(page.getByRole('link', { name: /View on AugmentrART/ })).toHaveAttribute('href', '/piece/tidal-orbit');
  await expectNoChrome(page);
  await page.screenshot({ path: testInfo.outputPath('embed.png') });

  await page.goto('/piece/tidal-orbit');
  await expect(page.locator('iframe[title="Tidal Orbit"]')).toBeVisible();
  await expect(page.getByLabel('Embed this piece on your site')).toHaveCount(0);
});

test('a draft or unknown piece has no embed page', async ({ page }) => {
  for (const slug of ['paper-comet', 'not-a-real-piece']) {
    await page.goto(`/embed/${slug}`);
    await expect(page.getByText('We could not find that.')).toBeVisible();
    await expect(page.locator('iframe')).toHaveCount(0);
    await expectNoChrome(page);
  }
});

test('a failed piece keeps the embed on the piece', async ({ page }) => {
  await page.route('**/api/pieces/tidal-orbit', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({ piece: { slug: 'tidal-orbit', title: 'Tidal Orbit', description: '', artist: { slug: 'mira-sol', name: 'Mira Sol' }, version: { htmlCode: '', cssCode: '', generatedCode: 'throw new Error("broken");' } } }),
  }));
  await page.goto('/embed/tidal-orbit');
  await expect(page.getByText('This piece could not run.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to the universe' })).toBeHidden();
  await expect(page.getByRole('link', { name: /View on AugmentrART/ })).toBeVisible();
});

test('another site can frame the embed page', async ({ page, baseURL }, testInfo) => {
  const site = await otherSite(`<iframe src="${baseURL}/embed/tidal-orbit" title="AugmentrART piece" width="100%" height="480" style="border:0"></iframe>`);
  try {
    await page.goto(site.url);
    const embed = page.frameLocator('iframe[title="AugmentrART piece"]');
    await expect(embed.getByRole('heading', { name: 'Tidal Orbit' })).toBeVisible();
    await expect(embed.frameLocator('iframe[title="Tidal Orbit"]').locator('body > *').first()).toBeAttached();
    await page.screenshot({ path: testInfo.outputPath('framed.png') });
  } finally {
    site.close();
  }
});

test('the owner alone gets the embed code, and unpublishing empties the embed page', async ({ page, browser, baseURL }, testInfo) => {
  test.skip(!signedInReady, 'Signed-in flow needs the configured test user and the local app.');
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const authorized = page.waitForRequest((request) => request.url().endsWith('/api/me') && Boolean(request.headers().authorization));
  await page.goto('/account');
  const authorization = (await authorized).headers().authorization!;

  // Signed in, but someone else's piece.
  const ownerCheck = page.waitForResponse((response) => response.url().endsWith('/api/editor/pieces/tidal-orbit'));
  await page.goto('/piece/tidal-orbit');
  expect((await ownerCheck).ok()).toBe(false);
  await expect(page.getByLabel('Embed this piece on your site')).toHaveCount(0);

  await page.goto('/workspace');
  await page.getByRole('button', { name: 'New piece' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
  await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
  const slug = new URL(page.url()).pathname.split('/').filter(Boolean).at(-1)!;
  const visitor = await browser.newContext({ viewport: page.viewportSize() });
  try {
    await page.getByRole('link', { name: 'Publish…' }).click();
    await page.getByRole('button', { name: 'Publish without a description' }).click();
    await expect(page.getByRole('status')).toContainText('Published.');

    await page.goto(`/piece/${slug}`);
    const code = page.getByRole('button', { name: 'Embed code' });
    await expect(code).toBeVisible();
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await code.click();
    await expect(page.getByText('Embed code copied.')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(`/embed/${slug}`);
    await page.getByRole('button', { name: 'Page link' }).click();
    await expect(page.getByText('Page link copied.')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL}/piece/${slug}`);
    await page.evaluate(() => {
      navigator.clipboard.writeText = async () => { throw new Error('Clipboard refused'); };
    });
    await code.click();
    await expect(page.getByText('Select the code and copy it.')).toBeVisible();
    const selectable = page.getByRole('textbox', { name: 'Selectable embed code' });
    await selectable.focus();
    await expect.poll(() => selectable.evaluate((element: HTMLTextAreaElement) => element.selectionEnd - element.selectionStart)).toBeGreaterThan(0);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath('owner.png'), fullPage: true });

    const other = await visitor.newPage();
    await other.goto(`${baseURL}/embed/${slug}`);
    await expect(other.locator('iframe')).toHaveCount(1);
    await page.goto(`/workspace/piece/${slug}/publish`);
    await page.getByRole('button', { name: 'Unpublish' }).click();
    await expect(page.getByText('Back to drafts. Only you can see it.')).toBeVisible();
    await other.reload();
    await expect(other.getByText('We could not find that.')).toBeVisible();
    await expect(other.locator('iframe')).toHaveCount(0);
  } finally {
    await visitor.close();
    await page.request.delete(`/api/workspace/pieces/${slug}`, { headers: { Authorization: authorization } }).catch(() => {});
  }
});

test('hand guide steps, traps focus and returns focus without opening the camera', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { cameraRequests: number }).cameraRequests = 0;
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => {
      (window as unknown as { cameraRequests: number }).cameraRequests++;
      throw new Error('Camera must stay off');
    };
  });
  await page.route('**/api/pieces?*', async route => {
    const response = await route.fetch();
    const data = await response.json() as { pieces: { thumbnailUrl: string | null }[] };
    data.pieces.forEach(piece => { piece.thumbnailUrl = '/favicon.ico'; });
    await route.fulfill({ response, json: data });
  });
  for (const path of ['/room', '/piece/tidal-orbit', '/room/image/tidal-orbit']) {
    await page.goto(path);
    const opener = page.getByRole('button', { name: 'Hand gesture guide' });
    await opener.click();
    const dialog = page.getByRole('dialog', { name: 'Hand gesture guide' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Shift+Tab');
    await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest('.hand-guide')))).toBe(true);
    await expect(dialog.getByRole('button', { name: /camera/i })).toHaveCount(0);
    for (const title of ['Look', 'Move', 'Orbit', 'Zoom', 'Stop safely']) {
      await expect(dialog.getByRole('heading', { name: title, exact: true })).toBeVisible();
      if (title !== 'Stop safely') await dialog.getByRole('button', { name: 'Next' }).click();
    }
    await expect(dialog.getByRole('button', { name: 'Next' })).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
    expect(await page.evaluate(() => (window as unknown as { cameraRequests: number }).cameraRequests)).toBe(0);
  }
});

test('wall overlay stops at ends and returns focus', async ({ page }) => {
  await page.goto('/artist/mira-sol/wall');
  const opener = page.getByRole('button', { name: /Open Tidal Orbit/ });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Artwork full view' });
  await expect(dialog).toBeVisible();
  const close = dialog.getByRole('button', { name: 'Close artwork' });
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest('.full-art-overlay')))).toBe(true);
  const previous = dialog.getByRole('button', { name: 'Previous' });
  while (await previous.isEnabled()) await previous.click();
  await expect(previous).toBeDisabled();
  const next = dialog.getByRole('button', { name: 'Next' });
  while (await next.isEnabled()) await next.click();
  await expect(next).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('single gallery piece uses the full view without exhibit navigation', async ({ page }) => {
  await page.route('**/api/pieces/tidal-orbit', async route => {
    const response = await route.fetch();
    const data = await response.json() as { piece: { version: { htmlCode: string } } };
    data.piece.version.htmlCode = '<div id="augmentrart-settings" data-piece-kind="2d"></div>';
    await route.fulfill({ response, json: data });
  });
  await page.goto('/view/tidal-orbit?form=immersive');
  const opener = page.getByRole('button', { name: 'Open artwork full view' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Artwork full view' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('navigation', { name: 'Exhibit navigation' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});
