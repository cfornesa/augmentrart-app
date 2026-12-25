import os from 'node:os';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { SKY_DEFAULTS } from '../../src/core/skyTheme.js';

const signedIn = Boolean(process.env.VITE_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY
  && process.env.E2E_CLERK_USER_EMAIL && process.env.ADMIN_CLERK_USER_ID);
const shots = process.env.SKY_SHOTS;

const changed = {
  ...SKY_DEFAULTS,
  page: { text: '#f0f0ff', muted: '#d0d8e0', panel: '#102030', accent: '#80e0ff' },
  fonts: { heading: 'lora', body: 'system', code: 'system' },
} as const;

async function set(page: Page, label: string, value: string) {
  await page.getByLabel(label, { exact: true }).evaluate((element: HTMLInputElement, next) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(element, next);
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

const stored = async (page: Page) => (await (await page.request.get('/api/sky-theme')).json()).theme;

// An admin's token, then the given test; the stored theme is removed afterwards.
async function asAdmin(page: Page, run: (headers: { Authorization: string }) => Promise<void>) {
  const request = page.waitForRequest((r) => r.url().endsWith('/api/admin/me') && Boolean(r.headers().authorization));
  await page.goto('/admin');
  const headers = { Authorization: (await request).headers().authorization! };
  await expect(page.getByRole('button', { name: 'Save sky' })).toBeVisible();
  try { await run(headers); }
  finally {
    // The first token may have expired by now; take a fresh one.
    const again = page.waitForRequest((r) => r.url().endsWith('/api/admin/me') && Boolean(r.headers().authorization));
    await page.goto('/admin');
    const authorization = (await again).headers().authorization!;
    expect((await page.request.delete('/api/admin/sky-theme', { headers: { authorization } })).status()).toBe(200);
  }
}

test.describe('celestial page colours and fonts', () => {
  test.skip(!signedIn, 'Needs the Clerk test keys, the test user and ADMIN_CLERK_USER_ID.');
  test.use({ storageState: async ({}, use, info) => {
    await use(signedIn ? path.join(os.tmpdir(), `augmentrart-app-e2e-auth-state-${info.project.name}.json`) : undefined);
  } });

  test('saved page colours and fonts show on the sky pages after reload', async ({ page }, info) => {
    await asAdmin(page, async () => {
      for (const [label, value] of [['Text colour', changed.page.text], ['Muted text colour', changed.page.muted],
        ['Panel colour', changed.page.panel], ['Accent colour', changed.page.accent]] as const) await set(page, label, value);
      await page.getByLabel('Heading font', { exact: true }).selectOption({ label: 'Lora' });
      await page.getByLabel('Body font', { exact: true }).selectOption({ label: 'System' });
      await page.getByLabel('Code font', { exact: true }).selectOption({ label: 'System' });
      await page.getByRole('button', { name: 'Save sky' }).click();
      await expect(page.getByText('Sky saved.')).toBeVisible();
      expect(await stored(page)).toEqual(changed);

      await page.goto('/feed');
      await page.reload();
      await expect(page.locator('.sky')).toBeAttached();
      await expect(page.locator('html')).toHaveCSS('color', 'rgb(240, 240, 255)');
      await expect(page.locator('html')).toHaveCSS('font-family', /^system-ui/);
      await expect(page.locator('h1')).toHaveCSS('font-family', /^Lora/);
      await expect(page.locator('.chrome-header')).toHaveCSS('background-color', 'rgb(16, 32, 48)');
      await expect(page.locator('.feed__card').first()).toHaveCSS('background-image', /rgb\(16, 32, 48\)/);
      await expect(page.locator('.feed__byline').first()).toHaveCSS('color', 'rgb(208, 216, 224)');
      await expect(page.locator('.feed__byline a').first()).toHaveCSS('color', 'rgb(128, 224, 255)');
      await page.locator('.feed__byline a').first().focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      await expect(page.locator('.feed__byline a').first()).toHaveCSS('outline-color', 'rgb(128, 224, 255)');
      if (shots) await page.screenshot({ path: `${shots}/feed-changed-${info.project.name}.png` });

      // Moving on to the room takes the theme's colours and fonts off the page again.
      await page.getByRole('link', { name: '← Back to the universe' }).click();
      await page.getByRole('link', { name: 'Collection room' }).click();
      await expect(page.locator('.room-page')).toBeVisible();
      await expect(page.locator('html')).not.toHaveClass(/sky-on/);
      expect((await page.locator('html').getAttribute('style')) ?? '').toBe('');
    });
  });

  test('a save below the contrast floor is refused by name and nothing changes', async ({ page }) => {
    await asAdmin(page, async () => {
      const before = await stored(page);
      for (const [label, value, pair] of [
        ['Text colour', '#666666', 'Text colour'],
        ['Muted text colour', '#bba681', 'Muted text colour'],
        ['Accent colour', '#c49440', 'Accent colour (links and focus)'],
      ] as const) {
        await page.goto('/admin');
        await set(page, label, value);
        await page.getByRole('button', { name: 'Save sky' }).click();
        await expect(page.getByRole('status')).toContainText(`${pair} on the sky is`);
        await expect(page.getByRole('status')).toContainText('Nothing was saved.');
        expect(await stored(page)).toEqual(before);
      }
      // White page colours on a grey sky: only the artists' own accents fall short.
      await page.goto('/admin');
      for (const label of ['Text colour', 'Muted text colour', 'Accent colour']) await set(page, label, '#ffffff');
      await set(page, 'Sky background', '#333333');
      await page.getByRole('button', { name: 'Save sky' }).click();
      await expect(page.getByRole('status')).toContainText(/Artist accent \w+ on the sky is/);
      expect(await stored(page)).toEqual(before);
    });
  });

  test('the layout holds under each heading font', async ({ page }, info) => {
    test.setTimeout(90_000);
    await asAdmin(page, async (headers) => {
      for (const [heading, face] of [['pinyon', /^"Pinyon Script"/], ['lora', /^Lora/], ['system', /^system-ui/]] as const) {
        const theme = { ...SKY_DEFAULTS, fonts: { ...SKY_DEFAULTS.fonts, heading } };
        expect((await page.request.put('/api/admin/sky-theme', { headers, data: theme })).status()).toBe(200);
        for (const [index, address] of ['/artists', '/feed', '/account', '/workspace', '/piece/', '/artist/', '/'].entries()) {
          let target: string = address;
          if (address.endsWith('/') && address.length > 1) {
            const { pieces } = await (await page.request.get('/api/pieces')).json();
            target = address === '/piece/' ? `/piece/${pieces[0].slug}` : `/artist/${pieces[0].artist.slug}`;
          }
          await page.goto(target);
          await expect(page.locator('.sky')).toBeAttached();
          if (target !== '/') await expect(page.locator('h1').first()).toBeVisible();
          await page.evaluate(() => document.fonts.ready);
          if (target !== '/') await expect(page.locator('h1').first()).toHaveCSS('font-family', face);
          const faults = await page.evaluate(() => {
            const found: string[] = [];
            if (document.documentElement.scrollWidth > innerWidth) found.push('page overflows');
            for (const element of document.querySelectorAll<HTMLElement>('h1, h2, h3, .piece-card__title > span:last-child')) {
              const box = element.getBoundingClientRect();
              if (!box.width) continue;
              const style = getComputedStyle(element);
              if (box.left < 0 || box.right > innerWidth + 1 || element.scrollWidth > element.clientWidth + 1) found.push(`wide: ${element.textContent}`);
              if (style.overflow !== 'visible' && element.scrollHeight > element.clientHeight + 1) found.push(`clipped: ${element.textContent}`);
            }
            return found;
          });
          expect(faults, `${heading} ${target}`).toEqual([]);
          if (shots) await page.screenshot({ path: `${shots}/${heading}-${index}-${info.project.name}.png` });
        }
      }
    });
  });
});
