import { expect, test, type Page } from '@playwright/test';
import { clerk } from '@clerk/testing/playwright';
import pg from 'pg';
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
