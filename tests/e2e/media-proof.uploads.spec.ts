import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { clerk } from '@clerk/testing/playwright';

type Asset = { id: string; title: string; role: 'image' | 'model'; intent: string };
const definitions = [
  { file: 'media-proof.png', role: 'image', intent: 'Background picture' },
  { file: 'media-proof.gif', role: 'image', intent: 'Background animation' },
  { file: 'media-proof.glb', role: 'model', intent: 'A 3D object' },
] as const;
let assets: Asset[];

async function authorization(page: Page) {
  const pending = page.waitForRequest(request => request.url().endsWith('/api/me') && Boolean(request.headers().authorization));
  await page.goto('/account');
  return (await pending).headers().authorization!;
}

async function signIn(page: Page) {
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
}

async function uploadFixtures(browser: Browser, baseURL: string) {
  const context = await browser.newContext({ baseURL });
  try {
    const page = await context.newPage();
    await signIn(page);
    const headers = { Authorization: await authorization(page) };
    const suffix = randomBytes(4).toString('hex');
    const uploaded: Asset[] = [];
    for (const item of definitions) {
      const title = `${item.file} ${suffix}`;
      const name = item.file;
      await page.goto('/workspace/uploads');
      await page.getByLabel(item.role === 'image' ? 'Picture (PNG, JPEG, GIF or WebP)' : '3D model (GLB or glTF)').check();
      await page.locator('#uploads-file').setInputFiles(fileURLToPath(new URL(`../fixtures/${item.file}`, import.meta.url)));
      await page.getByRole('button', { name: 'Upload' }).click();
      await expect(page.getByRole('status')).toContainText('Uploaded.');
      const row = page.locator('.uploads__row').filter({ has: page.getByText(name, { exact: true }) });
      await expect(row).toBeVisible();
      await row.getByRole('button', { name: 'Confirm file' }).click();
      await row.getByLabel('Title').fill(title);
      await row.getByLabel('Alt text').fill(item.intent);
      await row.getByRole('button', { name: 'Save details' }).click();
      await expect(page.locator('.uploads__row').filter({ has: page.getByText(title, { exact: true }) }).getByText('Ready', { exact: true })).toBeVisible();
      const response = await page.request.get('/api/uploads?' + new URLSearchParams({ q: title }), { headers });
      expect(response.ok()).toBeTruthy();
      const body = await response.json() as { files: Array<{ id: string; title: string; state: string }> };
      const file = body.files.find(entry => entry.title === title);
      expect(file?.state).toBe('ready');
      uploaded.push({ id: file!.id, title, role: item.role, intent: item.intent });
    }
    return uploaded;
  } finally { await context.close(); }
}

test.beforeAll(async ({ browser, baseURL }) => {
  if (!baseURL || !process.env.DATABASE_URL || !process.env.E2E_CLERK_USER_EMAIL) throw new Error('A local disposable database and configured Clerk test user are required.');
  const hosts = [new URL(baseURL).hostname, new URL(process.env.DATABASE_URL).hostname];
  if (hosts.some(host => !['localhost', '127.0.0.1', '[::1]'].includes(host))) throw new Error('Proof writes require a local app and database.');
  assets = await uploadFixtures(browser, baseURL);
});

async function pick(page: Page, files: Asset[]) {
  await page.getByRole('button', { name: 'Add media' }).click();
  for (const file of files) {
    await page.getByRole('button', { name: `Add ${file.title}` }).click();
    const selected = page.getByRole('list', { name: 'Selected media' }).getByRole('listitem').filter({ has: page.getByText(file.title, { exact: true }) });
    await selected.getByLabel('What is it for?').fill(file.intent);
  }
}

async function editorPiece(page: Page, files: Asset[], kind: '3d' | '2d' | 'none') {
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'New piece' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
  await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
  if (kind === '3d') {
    await page.getByLabel('Piece kind', { exact: true }).selectOption('3d');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Saved as version');
  }
  if (files.length) {
    await pick(page, files);
    if (kind === '2d') {
      await page.getByRole('tab', { name: 'HTML', exact: true }).click();
      await page.getByLabel('HTML code').fill(`<div style="position:fixed;inset:0;background-image:url(/files/${files[0]!.id});background-size:cover"></div>`);
    }
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Saved as version');
    await page.getByRole('button', { name: 'Close', exact: true }).click();
  } else {
    await page.getByLabel('HTML code').fill('<main style="background:navy;color:white">A quiet world</main>');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Saved as version');
  }
}

async function aiPiece(page: Page, files: Asset[], kind: '3d' | '2d' | 'none') {
  await page.goto('/workspace');
  await page.getByRole('link', { name: 'Make with a prompt' }).click();
  const status = await page.request.get('/api/ai/status', { headers: { Authorization: await authorization(page) } });
  expect((await status.json()).stub, 'Only the stub may generate proof pieces').toBe(true);
  await page.goto('/workspace/create');
  if (files.length) {
    await pick(page, files);
    await page.getByRole('button', { name: 'Close', exact: true }).click();
  }
  await page.getByLabel('Describe the piece you want to see').fill(
    kind === '3d' ? 'A rotating 3D object with the selected picture as its texture.' :
      kind === '2d' ? 'A flat scene with the selected picture as its background.' : 'A quiet world with no external assets.',
  );
  await page.getByRole('button', { name: 'Make it' }).click();
  await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
}

const cases = [
  { name: '3D picture PNG and model', kind: '3d', indexes: [0, 2] },
  { name: '3D picture GIF and model', kind: '3d', indexes: [1, 2] },
  { name: '2D PNG background', kind: '2d', indexes: [0] },
  { name: '2D GIF background', kind: '2d', indexes: [1] },
  { name: 'no external assets', kind: 'none', indexes: [] },
] as const;

for (const item of cases) {
  for (const path of ['editor', 'AI stub'] as const) {
    test(`${item.name} via ${path} publishes for a signed-out visitor`, async ({ page, browser }) => {
      test.setTimeout(90_000);
      await signIn(page);
      const selected = item.indexes.map(index => assets[index]!);
      if (path === 'editor') await editorPiece(page, selected, item.kind);
      else await aiPiece(page, selected, item.kind);
      const slug = new URL(page.url()).pathname.split('/').at(-1)!;
      await page.getByRole('link', { name: 'Publish…' }).click();
      await page.getByRole('button', { name: 'Publish without a description' }).click();
      await expect(page.getByRole('status')).toContainText('Published.');
      const visitor = await browser.newContext({ baseURL: new URL(page.url()).origin });
      try {
        const publicPage = await visitor.newPage();
        const responses = new Map<string, number>();
        publicPage.on('response', response => {
          const pathname = new URL(response.url()).pathname;
          if (pathname.startsWith('/files/')) responses.set(pathname, response.status());
        });
        await publicPage.goto(`/piece/${encodeURIComponent(slug)}`);
        await expect(publicPage.getByRole('heading', { level: 1 })).toBeVisible();
        const frame = publicPage.locator('iframe.piece-frame');
        await expect(frame).toBeVisible();
        const document = await frame.getAttribute('srcdoc');
        if (!selected.length) expect(document).not.toContain('/files/');
        for (const asset of selected) {
          expect(document).toContain(`/files/${asset.id}`);
          await expect.poll(() => responses.get(`/files/${asset.id}`), { timeout: 20_000 }).toBe(200);
        }
      } finally { await visitor.close(); }
    });
  }
}
