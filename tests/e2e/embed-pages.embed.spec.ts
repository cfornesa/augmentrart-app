import { test, expect } from '@playwright/test';
import { clerk, clerkSetup } from '@clerk/testing/playwright';
import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';

test.beforeAll(async () => {
  await clerkSetup({ publishableKey: process.env.VITE_CLERK_PUBLISHABLE_KEY!, secretKey: process.env.CLERK_SECRET_KEY! });
});

test('viewing surfaces and creator prompt privacy at the project width', async ({ page, browser, baseURL }) => {
  test.setTimeout(180_000);
  const email = process.env.E2E_CLERK_USER_EMAIL;
  if (!email || !process.env.DATABASE_URL) throw new Error('A configured test owner and disposable database are required');
  await page.goto('/');
  await clerk.signIn({ page, emailAddress: email });
  const profileResponse = page.waitForResponse(response => response.url().endsWith('/api/me') && response.ok());
  await page.goto('/account');
  const profile = await (await profileResponse).json() as { artist: { slug: string } };
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const slug = 'embed-walk-' + randomUUID();
  const title = 'Embed walk ' + slug;
  try {
    const artist = await pool.query<{ id: number }>('SELECT id FROM artists WHERE slug = $1', [profile.artist.slug]);
    const piece = await pool.query<{ id: number }>(
      "INSERT INTO pieces (slug, artist_id, title, description, status) VALUES ($1, $2, $3, 'A test description', 'active') RETURNING id",
      [slug, artist.rows[0]!.id, title],
    );
    for (const n of [1, 2]) {
      const version = await pool.query<{ id: number }>(
        "INSERT INTO piece_versions (piece_id, version_number, html_code, prompt) VALUES ($1, $2, '<main>Walk</main>', $3) RETURNING id",
        [piece.rows[0]!.id, n, 'Private creative direction'],
      );
      await pool.query('UPDATE pieces SET current_version_id = $1 WHERE id = $2', [version.rows[0]!.id, piece.rows[0]!.id]);
    }
  } finally { await pool.end(); }

  const visitor = await browser.newContext({ viewport: page.viewportSize(), baseURL });
  const guest = await visitor.newPage();
  try {
    for (const [viewer, owner] of [[page, true], [guest, false]] as const) {
      await viewer.goto('/piece/' + slug);
      await expect(viewer.getByRole('button', { name: 'Copy embed code', exact: true })).toBeVisible();
      await expect(viewer.getByText('Private creative direction')).toHaveCount(owner ? 1 : 0);
      await expect(viewer.getByText(/Version 1 ·/)).toHaveCount(owner ? 1 : 0);
      await expect(viewer.getByText('AI Profile', { exact: true })).toHaveCount(0);
      await expect(viewer.getByText('AI Persona', { exact: true })).toHaveCount(0);
      await viewer.evaluate(() => {
        navigator.clipboard.writeText = async () => { throw new Error('Clipboard refused'); };
      });
      await viewer.getByRole('button', { name: 'Copy embed code', exact: true }).click();
      await expect(viewer.getByText('Select the code and copy it.')).toBeVisible();
      await viewer.getByRole('textbox', { name: 'Selectable embed code' }).focus();
      await viewer.goto('/view/' + slug + '?form=immersive');
      await expect(viewer.getByRole('button', { name: 'Copy embed code (custom)' })).toBeVisible();
      await expect(viewer.getByRole('button', { name: 'Copy embed code (CMS)' })).toBeVisible();
      await expect(viewer.getByRole('button', { name: 'Copy page link' })).toBeVisible();
      await viewer.goto('/room?artist=' + encodeURIComponent(profile.artist.slug));
      await expect(viewer.getByRole('button', { name: 'Copy embed code (custom)' })).toBeVisible();
      await expect(viewer.getByRole('region', { name: 'Collection details' })).toBeVisible();
      await viewer.goto('/artist/' + encodeURIComponent(profile.artist.slug));
      await expect(viewer.getByRole('button', { name: 'Copy embed code', exact: true })).toBeVisible();
      await viewer.route('**/api/pieces?*', async route => {
        const response = await route.fetch();
        const data = await response.json() as { pieces: { slug: string; thumbnailUrl: string | null }[] };
        for (const item of data.pieces) if (item.slug === slug) {
          item.thumbnailUrl = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="purple"/></svg>');
        }
        await route.fulfill({ response, json: data });
      });
      await viewer.goto('/room/image/' + slug);
      await viewer.getByRole('button', { name: 'Image controls' }).click();
      const panel = viewer.getByRole('dialog', { name: 'Image controls' });
      await expect(panel.getByRole('button', { name: 'Copy embed code (custom)' })).toBeVisible();
      await expect(panel.getByRole('button', { name: 'Copy embed code (CMS)' })).toBeVisible();
      await expect(panel.getByRole('button', { name: 'Copy page link' })).toBeVisible();
      await viewer.unroute('**/api/pieces?*');
    }
    await page.goto('/workspace/piece/' + slug);
    const setting = page.getByLabel('Show Creative Prompt publicly');
    await expect(setting).toHaveValue('off');
    await setting.selectOption('on');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(setting).toHaveValue('on');
    await guest.goto('/piece/' + slug);
    await expect(guest.getByText('Private creative direction')).toBeVisible();
    await expect(guest.getByText(/Version 1 ·/)).toHaveCount(0);
    await page.goto('/piece/' + slug);
    await expect(page.getByText('Private creative direction')).toBeVisible();
  } finally { await visitor.close(); }
});
