import { AI_LIMITS } from '../../src/core/aiRules.js';
import { expect, test, type Page } from '@playwright/test';
import { clerk } from '@clerk/testing/playwright';
import pg from 'pg';

function isLocalUrl(value: string) {
  try { const host = new URL(value).hostname.replace(/^\[|\]$/g, ''); return host === 'localhost' || host === '::1' || /^127(?:\.\d{1,3}){3}$/.test(host); }
  catch { return false; }
}

async function expectNoSidewaysScroll(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test('a signed-out visitor who opens the creation screen goes to sign-in', async ({ page }) => {
  test.skip(!process.env.VITE_CLERK_PUBLISHABLE_KEY && !process.env.E2E_BASE_URL, 'Missing VITE_CLERK_PUBLISHABLE_KEY; the screen cannot tell that nobody is signed in.');
  await page.goto('/workspace/create');
  await expect(page).toHaveURL(/\/sign-in/);
});

test.describe('signed in, with the stub', () => {
  const missing = ['VITE_CLERK_PUBLISHABLE_KEY', 'CLERK_SECRET_KEY', 'E2E_CLERK_USER_EMAIL', 'DATABASE_URL'].filter((name) => !process.env[name]);
  const reason = process.env.E2E_BASE_URL && !isLocalUrl(process.env.E2E_BASE_URL) ? 'E2E_BASE_URL points to a non-local host; signed-in specs run only against the local app.'
    : missing.length ? `Missing ${missing.join(', ')}; this flow needs the configured test user and the local database.`
      : !isLocalUrl(process.env.DATABASE_URL!) ? 'DATABASE_URL is not a local database; the spec writes the run ledger and will not touch it.'
        : undefined;
  if (reason) console.warn(`[e2e ai] Signed-in flow skipped: ${reason}`);
  test.skip(Boolean(reason), reason ?? 'Signed-in flow unavailable.');

  let database: pg.Pool;
  let authorization: string;
  let artistSlug: string;
  let lastRunId: number | undefined;
  let made: string[];

  test.beforeAll(() => { if (!reason) database = new pg.Pool({ connectionString: process.env.DATABASE_URL }); });
  test.afterAll(async () => { await database?.end(); });

  test.beforeEach(async ({ page }) => {
    made = []; lastRunId = undefined;
    await page.goto('/');
    await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
    const pending = page.waitForRequest((request) => request.url().endsWith('/api/me') && Boolean(request.headers().authorization));
    await page.goto('/account');
    authorization = (await pending).headers().authorization!;
    artistSlug = await page.getByLabel('Address').inputValue();
    const status = await (await page.request.get('/api/ai/status', { headers: { Authorization: authorization } })).json() as { stub?: boolean };
    test.skip(status.stub !== true, 'The server does not report the AI stub; this spec creates nothing against a real provider.');
    lastRunId = (await database.query<{ id: number }>('SELECT COALESCE(max(id), 0)::int AS id FROM ai_runs')).rows[0]!.id;
  });

  test.afterEach(async ({ page }) => {
    for (const slug of made) await page.request.delete(`/api/workspace/pieces/${encodeURIComponent(slug)}`, { headers: { Authorization: authorization } });
    // Only the ledger rows of this test go, so the daily limit starts clean each time.
    if (lastRunId !== undefined) await database.query('DELETE FROM ai_runs WHERE id > $1', [lastRunId]);
  });

  const slugInUrl = (page: Page) => new URL(page.url()).pathname.split('/').filter(Boolean).at(-1)!;

  async function makeBlankPiece(page: Page) {
    await page.goto('/workspace');
    await page.getByRole('button', { name: 'New piece' }).click();
    await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
    await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
    made.push(slugInUrl(page));
  }

  async function code(page: Page) {
    const values: Record<string, string> = {};
    for (const name of ['HTML', 'CSS', 'JS']) {
      await page.getByRole('tab', { name, exact: true }).click();
      values[name] = await page.getByLabel(`${name} code`).inputValue();
    }
    await page.getByRole('tab', { name: 'HTML', exact: true }).click();
    return values;
  }

  async function askForChange(page: Page, target: string, words: string) {
    await page.getByLabel('What should change').selectOption({ label: target });
    await page.getByLabel('Describe the change').fill(words);
    await page.getByRole('button', { name: 'Change it' }).click();
  }

  async function workspaceSlugs(page: Page) {
    const response = await page.request.get('/api/workspace/pieces', { headers: { Authorization: authorization } });
    expect(response.ok()).toBe(true);
    return JSON.stringify(await response.json());
  }

  test('create, save, edit one part, undo, publish, and view signed out', async ({ page, browser }) => {
    await page.goto('/workspace');
    await page.getByRole('link', { name: 'Make with a prompt' }).click();
    await page.getByLabel('Describe the piece you want to see').fill('A small imagined world.');
    await expect(page.getByText(`You have ${AI_LIMITS.dailyPerArtist} of ${AI_LIMITS.dailyPerArtist} runs left. Each run comes back 24 hours after you use it.`)).toBeVisible();
    await expectNoSidewaysScroll(page);
    await page.getByRole('button', { name: 'Make it' }).click();
    await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
    const slug = slugInUrl(page);
    made.push(slug);
    const title = await page.getByLabel('Piece title').inputValue();
    expect(title).toBe('A Small Imagined World');
    await expect(page.frameLocator('iframe').getByText('Made from a thought')).toBeVisible();

    await page.getByLabel('HTML code').fill('<main>Saved by hand</main>');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Saved as version 2.' })).toBeVisible();
    const before = await code(page);

    await askForChange(page, 'Layout (HTML)', 'Add a small change.');
    await expect(page.getByRole('status').filter({ hasText: 'Changed. Saved as version 3.' })).toBeVisible();
    expect(await code(page)).toEqual({ ...before, HTML: `${before.HTML}\n<!-- a small change -->` });
    await expectNoSidewaysScroll(page);
    await page.reload();
    await expect(page.getByLabel('HTML code')).toHaveValue(`${before.HTML}\n<!-- a small change -->`);

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByLabel('HTML code')).toHaveValue(before.HTML!);
    expect(await code(page)).toEqual(before);

    await page.getByRole('link', { name: 'Publish…' }).click();
    await page.getByLabel('Description').fill('Made with the stub in a browser test.');
    await page.getByRole('button', { name: 'Publish with this description' }).click();
    await expect(page.getByRole('status')).toContainText('Published.');

    const visitor = await browser.newContext({ viewport: page.viewportSize() });
    try {
      const signedOut = await visitor.newPage();
      await signedOut.goto(`/piece/${encodeURIComponent(slug)}`);
      await expect(signedOut.getByText('Made with the stub in a browser test.')).toBeVisible();
      await expect(signedOut.frameLocator(`iframe[title="${title}"]`).getByText('Saved by hand')).toBeVisible();
      await expectNoSidewaysScroll(signedOut);
    } finally { await visitor.close(); }
  });

  test('one edit for a repeated text changes every place and nothing else', async ({ page }) => {
    await page.goto('/workspace/create');
    await page.getByLabel('Describe the piece you want to see').fill('A small imagined world.');
    await page.getByRole('button', { name: 'Make it' }).click();
    await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
    made.push(slugInUrl(page));
    const before = await code(page);
    expect(before.HTML!.split('o')).toHaveLength(3);

    await askForChange(page, 'Layout (HTML)', 'Change every o to a zero. [stub:repeat]');
    await expect(page.getByRole('status').filter({ hasText: 'Changed. Saved as version 2.' })).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('HTML code')).toHaveValue('<main>Made fr0m a th0ught</main>');
    expect(await code(page)).toEqual({ ...before, HTML: '<main>Made fr0m a th0ught</main>' });
    await expect(page.frameLocator('iframe').getByText('Made fr0m a th0ught')).toBeVisible();
    await expectNoSidewaysScroll(page);
  });

  test('the creation screen explains each run that makes no piece', async ({ page }) => {
    const before = await workspaceSlugs(page);
    await page.goto('/workspace/create');
    const words = page.getByLabel('Describe the piece you want to see');
    const make = page.getByRole('button', { name: 'Make it' });
    for (const [marker, sentence] of [
      ['[stub:fail]', 'We could not reach the AI. Nothing was saved. Try again.'],
      ['[stub:empty]', 'The AI did not send back a piece. Nothing was saved. Try again.'],
      ['[stub:refuse]', 'The AI would not make that. Try describing it another way.'],
    ]) {
      await words.fill(`A piece ${marker}`);
      await make.click();
      await expect(page.getByRole('alert')).toHaveText(sentence!);
      await expect(page.getByRole('alert').getByRole('button', { name: 'Try again' })).toHaveCount(0);
      await expect(words).toHaveValue(`A piece ${marker}`);
    }
    await expect(page.getByText(`You have ${AI_LIMITS.dailyPerArtist - 3} of ${AI_LIMITS.dailyPerArtist} runs left. Each run comes back 24 hours after you use it.`)).toBeVisible();

    // The stub has no timeout marker, so the browser gives the server's 504 answer.
    await page.route('**/api/ai/pieces', (route) => route.fulfill({ status: 504, contentType: 'application/json', body: JSON.stringify({ error: 'ai_timeout' }) }));
    await words.fill('A slow piece');
    await make.click();
    await expect(page.getByRole('alert')).toHaveText('That took too long, so nothing was saved. Try something simpler.');
    await expectNoSidewaysScroll(page);
    await expect(page).toHaveURL(/\/workspace\/create$/);
    expect(await workspaceSlugs(page)).toBe(before);
  });

  test('an edit that saves nothing says why and leaves the piece as it was', async ({ page }) => {
    await makeBlankPiece(page);
    const before = await code(page);
    const alert = page.locator('.editor__edit-error');
    const unchanged = async () => {
      expect(await code(page)).toEqual(before);
      await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
    };

    // The stub always edits the HTML, so the server rejects its answer to a CSS request.
    await askForChange(page, 'Style (CSS)', 'Make it blue.');
    await expect(alert).toHaveText('The AI did not send back a piece. Nothing was saved. Try again.');
    await unchanged();

    await askForChange(page, 'Layout (HTML)', 'Change it [stub:refuse]');
    await expect(alert).toHaveText('The AI would not make that. Try describing it another way.');
    await unchanged();

    // No stub marker gives a timeout or an edit that changes nothing, so the browser gives those answers.
    for (const [status, error, sentence] of [
      [504, 'ai_timeout', 'That took too long, so nothing was saved. Try something simpler.'],
      [422, 'ai_no_change', 'The AI could not make that change. Nothing changed. Try naming the part differently.'],
    ] as const) {
      await page.route('**/api/ai/pieces/*/edits', (route) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ error }) }), { times: 1 });
      await askForChange(page, 'Layout (HTML)', `A change that ends in ${error}.`);
      await expect(alert).toHaveText(sentence);
      await expectNoSidewaysScroll(page);
      await unchanged();
    }
  });

  test('at the daily run limit both screens say so', async ({ page }) => {
    await makeBlankPiece(page);
    const editorUrl = page.url();
    // The ledger the server reads, filled up to the real limit for this artist.
    await database.query(
      "INSERT INTO ai_runs (artist_id, kind, status, model, finished_at) SELECT id, 'create', 'done', 'e2e-seed', NOW() FROM artists, generate_series(1, $2::int) WHERE slug = $1",
      [artistSlug, AI_LIMITS.dailyPerArtist],
    );
    const sentence = 'You have used your runs in the last 24 hours. Try again when earlier runs expire.';

    await page.goto('/workspace/create');
    await expect(page.getByText(`You have 0 of ${AI_LIMITS.dailyPerArtist} runs left. Each run comes back 24 hours after you use it.`)).toBeVisible();
    await page.getByLabel('Describe the piece you want to see').fill('One more.');
    await page.getByRole('button', { name: 'Make it' }).click();
    await expect(page.getByRole('alert')).toHaveText(sentence);
    await expectNoSidewaysScroll(page);

    await page.goto(editorUrl);
    await askForChange(page, 'Layout (HTML)', 'One more.');
    await expect(page.locator('.editor__edit-error')).toHaveText(sentence);
    await expectNoSidewaysScroll(page);
  });

  test('with AI not configured the creation screen says so and offers no run', async ({ page }) => {
    // The server's own not-configured answer is covered by the route tests.
    await page.route('**/api/ai/status', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ configured: false, stub: false, remainingToday: 10 }) }));
    await page.goto('/workspace/create');
    await page.getByLabel('Describe the piece you want to see').fill('Anything.');
    await expect(page.getByRole('alert')).toHaveText('Making with AI is not available right now.');
    await expect(page.getByRole('button', { name: 'Make it' })).toBeDisabled();
    await expectNoSidewaysScroll(page);
  });

  test("another artist's piece cannot be edited", async ({ page }) => {
    await page.goto('/workspace/piece/tidal-orbit');
    await expect(page.getByText('We could not find that.')).toBeVisible();
    const response = await page.request.post('/api/ai/pieces/tidal-orbit/edits', {
      headers: { Authorization: authorization },
      data: { baseVersionId: 1, target: 'html', prompt: 'Change it.' },
    });
    expect(response.status()).toBe(404);
    await expectNoSidewaysScroll(page);
  });
});
