import { expect, test } from '@playwright/test';
import { clerk } from '@clerk/testing/playwright';
import { unzipSync, strFromU8 } from 'fflate';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

test.skip(Boolean(process.env.E2E_BASE_URL || !process.env.E2E_CLERK_USER_EMAIL), 'Requires the local test owner.');

test('room and wall downloads at the project viewport', async ({ page, browser }, info) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
  const pending = page.waitForRequest(r => r.url().endsWith('/api/me') && Boolean(r.headers().authorization));
  await page.goto('/account');
  const authorization = (await pending).headers().authorization!;
  const headers = { authorization };
  const me = await page.request.get('/api/me', { headers });
  const { artist } = await me.json() as { artist: { slug: string } };
  const slugs: string[] = [];
  const run = Date.now().toString(36);
  async function create(label: string, status: 'draft' | 'active' | 'archived', off = false) {
    const response = await page.request.post('/api/workspace/pieces', { headers, data: { title: `Walk ${info.project.name} ${run} ${label}` } });
    expect(response!.status()).toBe(201);
    const { piece } = await response.json() as { piece: { slug: string; title: string } };
    slugs.push(piece.slug);
    if (off) {
      const view = await (await page.request.get(`/api/editor/pieces/${piece.slug}`, { headers })).json() as { version: { id: number } };
      const saved = await page.request.post(`/api/editor/pieces/${piece.slug}/versions`, { headers, data: {
        baseVersionId: view.version.id, htmlCode: '<div id="augmentrart-settings" data-download="off"></div>', cssCode: '', generatedCode: ''
      } });
      expect(saved.status()).toBe(201);
    }
    if (status !== 'draft') {
      for (const to of status === 'archived' ? ['active', 'archived'] : ['active']) {
        const moved = await page.request.post(`/api/publishing/pieces/${piece.slug}/status`, { headers, data: { to } });
        expect(moved.ok()).toBeTruthy();
      }
    }
    return { ...piece, title: `Walk ${info.project.name} ${run} ${label}` };
  }
  try {
    const active = await create('Published', 'active');
    const draft = await create('Draft', 'draft');
    const archived = await create('Archived', 'archived');
    const off = await create('Off', 'active', true);
    await page.goto('/room');
    await expect(page.getByRole('button', { name: 'Download collection ZIP' })).toBeVisible();
    const offOpen = page.getByRole('button', { name: `Open ${off.title}`, exact: true });
    await offOpen.click();
    if (!await page.getByRole('dialog', { name: 'Artwork full view' }).isVisible()) await offOpen.click();
    await expect(page.getByText('Download is off for this piece.')).toBeVisible();
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    const open = page.getByRole('button', { name: `Open ${active.title}`, exact: true });
    await open.click();
    if (!await page.getByRole('dialog', { name: 'Artwork full view' }).isVisible()) await open.click();
    const single = page.getByRole('button', { name: 'Download piece' });
    await expect(single).toBeVisible();
    const [html] = await Promise.all([page.waitForEvent('download'), single.click()]);
    const directory = info.outputPath('offline');
    await mkdir(directory, { recursive: true });
    const singlePath = path.join(directory, 'single', active.slug + '.html');
    const singleZip = unzipSync(await readFile((await html.path())!));
    const { writeFile } = await import('node:fs/promises');
    for (const [name, bytes] of Object.entries(singleZip)) {
      const output = path.join(directory, 'single', name);
      await mkdir(path.dirname(output), { recursive: true });
      await writeFile(output, bytes);
    }
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    const archives: string[] = [];
    for (const kind of ['collection', 'wall'] as const) {
      const context = await browser.newContext({
        storageState: await page.context().storageState(),
        viewport: page.viewportSize() ?? undefined,
        acceptDownloads: true,
      });
      const zipPage = await context.newPage();
      await zipPage.goto(new URL(kind === 'collection' ? '/room' : `/artist/${artist.slug}/wall`, page.url()).href);
      const button = zipPage.getByRole('button', { name: `Download ${kind} ZIP` });
      await expect(button).toBeVisible();
      const downloadEvent = zipPage.waitForEvent('download', { timeout: 15_000 }).catch(() => null);
      const responseEvent = zipPage.waitForResponse(r => r.url().includes(`/api/download/${kind}.zip`) && r.request().method() === 'GET', { timeout: 15_000 }).catch(() => null);
      await button.click({ timeout: 10_000 });
      const response = await responseEvent;
      expect(response).not.toBeNull();
      expect(response!.status()).toBe(200);
      const download = await downloadEvent;
      expect(download, `Browser download for ${kind}`).not.toBeNull();
      const zipPath = path.join(directory, `${kind}.zip`);
      await download!.saveAs(zipPath);
      await context.close();
      const { readFile } = await import('node:fs/promises');
      const files = unzipSync(await readFile(zipPath));
      const readme = strFromU8(files.README!);
      for (const [piece, reason] of [[draft, 'Not published'], [archived, 'Not published'], [off, 'Download disabled']] as const) {
        expect(files[`pieces/${piece.slug}.html`]).toBeUndefined();
        expect(readme).toContain(`- ${piece.title} — ${reason}`);
      }
      expect(files[`pieces/${active.slug}.html`]).toBeDefined();
      for (const [name, bytes] of Object.entries(files)) {
        if (!/^pieces\/[^/]+\.html$/.test(name)) continue;
        const output = path.join(directory, kind, name);
        await mkdir(path.dirname(output), { recursive: true });
        await writeFile(output, bytes);
        archives.push(output);
      }
    }
    const offline = await browser.newContext({ offline: true });
    try {
      const disk = await offline.newPage();
      for (const file of [singlePath, ...archives]) {
        await disk.goto(pathToFileURL(file).href);
        await expect(disk.locator('body')).toContainText('Microphone access is excluded');
      }
    } finally { await offline.close(); }
    // Simulate a signed-in viewer who cannot read this artist's private editor data.
    await page.route('**/api/editor/pieces/*', route => route.fulfill({ status: 404, json: { error: 'not_found' } }));
    await page.route('**/api/me', route => route.fulfill({ json: { artist: { slug: 'another-artist' } } }));
    await page.goto(`/artist/${artist.slug}/wall`);
    await expect(page.getByRole('heading', { name: /gallery wall/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Download wall ZIP' })).toHaveCount(0);
    await page.goto('/room');
    const otherOpen = page.getByRole('button', { name: `Open ${active.title}`, exact: true });
    await otherOpen.click();
    if (!await page.getByRole('dialog', { name: 'Artwork full view' }).isVisible()) await otherOpen.click();
    await expect(page.getByRole('dialog', { name: 'Artwork full view' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Download piece' })).toHaveCount(0);
    await page.unrouteAll();
    const signedOut = await browser.newContext();
    try {
      const guest = await signedOut.newPage();
      for (const url of ['/room', `/artist/${artist.slug}/wall`]) {
        await guest.goto(new URL(url, page.url()).href);
        await expect(guest.getByRole('heading').first()).toBeVisible();
        await expect(guest.getByRole('button', { name: /Download (collection|wall) ZIP/ })).toHaveCount(0);
      }
    } finally { await signedOut.close(); }
  } catch (error) {
    console.error("Download walk failed", error);
    throw error;
  } finally {
    await Promise.all(slugs.map(slug => page.request.delete(`/api/workspace/pieces/${slug}`, { headers, timeout: 5000 }).catch(() => {})));
  }
});
