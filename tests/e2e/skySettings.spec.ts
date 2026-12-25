import os from 'node:os';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { SKY_DEFAULTS } from '../../src/core/skyTheme.js';

const signedIn = Boolean(process.env.VITE_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY
  && process.env.E2E_CLERK_USER_EMAIL && process.env.ADMIN_CLERK_USER_ID);
const shots = process.env.SKY_SHOTS;

async function colour(page: Page, label: string, value: string) {
  await page.getByLabel(label, { exact: true }).evaluate((element, next) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(element, next);
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

const variables = (page: Page, selector: string) => page.locator(selector).evaluate((element: HTMLElement) =>
  Object.fromEntries(['background', 'nebula-1', 'nebula-2', 'nebula-3', 'grid', 'star-turn', 'galaxy-turn', 'drift-1']
    .map((name) => [name, element.style.getPropertyValue(`--sky-${name}`)])));

const starColours = (page: Page, selector: string) => page.locator(`${selector} .sky__star`)
  .evaluateAll((stars) => [...new Set(stars.map((star) => getComputedStyle(star).backgroundColor))].sort());

const open = async (page: Page) => {
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Celestial sky' })).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Sky on' })).toBeVisible();
};

const save = async (page: Page) => {
  await page.getByRole('button', { name: 'Save sky' }).click();
  await expect(page.getByText('Sky saved.')).toBeVisible();
};

test.describe('celestial sky settings', () => {
  test.skip(!signedIn, 'Needs the Clerk test keys, the test user and ADMIN_CLERK_USER_ID.');
  test.use({ storageState: async ({}, use, info) => {
    await use(signedIn ? path.join(os.tmpdir(), `augmentrart-app-e2e-auth-state-${info.project.name}.json`) : undefined);
  } });

  test('an admin saves every field, sees it on the home page, switches the sky off and resets it', async ({ page }, info) => {
    test.setTimeout(90_000);
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => 8, configurable: true });
      Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => 8, configurable: true });
    });
    const authRequest = page.waitForRequest((request) => request.url().endsWith('/api/admin/me') && Boolean(request.headers().authorization));
    await open(page);
    const headers = { Authorization: (await authRequest).headers().authorization! };
    const roomLook = await (await page.request.get('/api/platform-room-look')).json();
    try {
      // The admin page keeps the default look; only the contained preview draws a sky.
      await expect(page.locator('html')).not.toHaveClass(/sky-on/);
      await expect(page.locator('.sky:not(.sky--contained)')).toHaveCount(0);
      await expect(page.locator('.sky-preview .sky')).toHaveCount(1);
      await expect(page.getByRole('switch', { name: 'Sky on' })).toBeChecked();

      // Every field is reached by Tab, in order, under its own name.
      const names = ['Sky on', 'Sky background', 'Nebula colour 1', 'Nebula colour 2', 'Nebula colour 3',
        'Grid and ring colour', 'Star colour 1', 'Star colour 2', 'Star colour 3', 'Star colour 4', 'Star colour 5',
        'Sky density', 'Star rotation still', 'Star rotation speed', 'Galaxy rotation still', 'Galaxy rotation',
        'Nebula drift still', 'Nebula drift', 'Shooting stars', 'Text colour', 'Muted text colour', 'Panel colour',
        'Accent colour', 'Heading font', 'Body font', 'Code font'];
      await page.getByRole('switch', { name: 'Sky on' }).focus();
      for (const [index, name] of names.entries()) {
        const field = page.getByLabel(name, { exact: true });
        await expect(field, name).toBeFocused();
        if (index < names.length - 1) await page.keyboard.press('Tab');
      }
      for (const name of ['Save sky', 'Reset to AH defaults']) {
        await page.keyboard.press('Tab');
        await expect(page.getByRole('button', { name })).toBeFocused();
      }

      await colour(page, 'Sky background', '#101820');
      for (const [index, value] of ['#112233', '#223344', '#334455'].entries()) await colour(page, `Nebula colour ${index + 1}`, value);
      await colour(page, 'Grid and ring colour', '#445566');
      for (let index = 1; index <= 5; index++) await colour(page, `Star colour ${index}`, `#0000${index}0`);
      await page.getByLabel('Sky density', { exact: true }).fill('120');
      await page.getByLabel('Star rotation speed', { exact: true }).fill('90');
      await page.getByLabel('Galaxy rotation', { exact: true }).fill('120');
      await page.getByLabel('Nebula drift', { exact: true }).fill('40');
      await page.getByRole('switch', { name: 'Shooting stars' }).uncheck();

      const changed = { background: '#101820', 'nebula-1': '#112233', 'nebula-2': '#223344', 'nebula-3': '#334455',
        grid: '#445566', 'star-turn': '90s', 'galaxy-turn': '120s', 'drift-1': '40s' };
      const changedStars = [1, 2, 3, 4, 5].map((index) => `rgb(0, 0, ${index * 16})`).sort();
      // The preview follows the fields before any save.
      expect(await variables(page, '.sky-preview .sky')).toEqual(changed);
      await expect(page.locator('.sky-preview .sky__star')).toHaveCount(120);
      expect(await starColours(page, '.sky-preview')).toEqual(changedStars);
      await expect(page.locator('.sky-preview canvas')).toHaveCount(0);
      if (shots) await page.locator('.sky-editor').screenshot({ path: `${shots}/admin-${info.project.name}.png` });
      await save(page);

      await page.goto('/');
      await page.reload();
      await expect(page.locator('.sky__star')).toHaveCount(120);
      expect(await variables(page, '.sky')).toEqual(changed);
      expect(await starColours(page, '.sky')).toEqual(changedStars);
      await expect(page.locator('.sky')).toHaveCSS('background-color', 'rgb(16, 24, 32)');
      await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(16, 24, 32)');
      await expect(page.locator('.sky__disc')).toHaveCSS('animation-duration', '90s');
      await expect(page.locator('.sky__grid')).toHaveCSS('animation-duration', '120s');
      await expect(page.locator('.sky__wash--3')).toHaveCSS('animation-duration', '60s');
      await expect(page.locator('.sky canvas')).toHaveCount(0);
      if (shots) await page.screenshot({ path: `${shots}/home-changed-${info.project.name}.png` });

      // Still speeds are kept as 0 and nothing moves for them.
      await open(page);
      for (const name of ['Star rotation still', 'Galaxy rotation still', 'Nebula drift still']) await page.getByRole('switch', { name }).check();
      await page.getByRole('switch', { name: 'Shooting stars' }).check();
      await save(page);
      await page.goto('/');
      await expect(page.locator('.sky canvas')).toHaveCount(1);
      expect(await variables(page, '.sky')).toMatchObject({ 'star-turn': '0s', 'galaxy-turn': '0s', 'drift-1': '0s' });
      expect(await page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === 'running'
        && ((animation.effect as KeyframeEffect).target as Element | null)?.matches('.sky__disc, .sky__grid, .sky__wash')).length)).toBe(0);

      // Off: no sky element, no class, no pause switch.
      await open(page);
      await page.getByRole('switch', { name: 'Sky on' }).uncheck();
      await expect(page.locator('.sky')).toHaveCount(0);
      await save(page);
      const read = page.waitForResponse((response) => response.url().endsWith('/api/sky-theme'));
      await page.goto('/');
      await read;
      const menu = page.getByRole('button', { name: 'Menu' });
      if (await menu.isVisible()) await menu.click();
      await expect(page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: 'Artists' })).toBeVisible();
      await expect(page.locator('.sky')).toHaveCount(0);
      await expect(page.locator('html')).not.toHaveClass(/sky-on/);
      await expect(page.getByRole('switch', { name: 'Pause sky', includeHidden: true })).toHaveCount(0);
      await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(13, 11, 20)');
      if (shots) await page.screenshot({ path: `${shots}/home-off-${info.project.name}.png` });

      // Cancel keeps the row; Reset deletes it.
      await open(page);
      await page.getByRole('button', { name: 'Reset to AH defaults' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
      expect((await (await page.request.get('/api/sky-theme')).json()).theme.enabled).toBe(false);
      await page.getByRole('button', { name: 'Reset to AH defaults' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Reset', exact: true }).click();
      await expect(page.getByText('Sky reset to AH defaults.')).toBeVisible();
      await expect(page.getByRole('switch', { name: 'Sky on' })).toBeChecked();
      expect(await (await page.request.get('/api/sky-theme')).json()).toEqual({ theme: SKY_DEFAULTS });
      await page.goto('/');
      await expect(page.locator('.sky__star')).toHaveCount(28);
      expect(await variables(page, '.sky')).toEqual({ background: '#000000', 'nebula-1': '#00b4d2', 'nebula-2': '#d22d8c',
        'nebula-3': '#d7912d', grid: '#c89b3c', 'star-turn': '60s', 'galaxy-turn': '300s', 'drift-1': '55s' });
      expect(await (await page.request.get('/api/platform-room-look')).json()).toEqual(roomLook);
    } finally {
      expect((await page.request.delete('/api/admin/sky-theme', { headers })).status()).toBe(200);
    }
  });
});
