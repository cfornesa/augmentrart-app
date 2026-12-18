import { test, expect } from '@playwright/test';
import { clerk, clerkSetup } from '@clerk/testing/playwright';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const widths = [375, 500, 1280];
const routes = [['home', '/'], ['piece', '/piece/tidal-orbit'], ['room', '/room'], ['wall', '/artist/mira-sol/wall']];

test('site chrome menu and layout walk', async ({ browser }) => {
  const emailAddress = process.env.E2E_CLERK_USER_EMAIL;
  if (!emailAddress) throw new Error('Clerk test user is required');
  await clerkSetup();
  const evidence = process.env.CHROME_EVIDENCE_DIR;
  if (evidence) await mkdir(evidence, { recursive: true });
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: width < 600 });
    const page = await context.newPage();
    for (const state of ['signed-out', 'signed-in']) {
      if (state === 'signed-in') {
        await page.goto('/');
        await clerk.signIn({ page, emailAddress });
      }
      for (const [name, route] of routes) {
        await page.goto(route);
        const menu = page.getByRole('button', { name: 'Menu' });
        await expect(menu).toBeVisible();
        await expect(menu).toHaveAttribute('aria-expanded', 'false');
        const toolbar = page.locator('.room-toolbar').first();
        if (name === 'room' || name === 'wall') {
          await expect(toolbar).toBeVisible();
          const headerBox = await page.locator('.chrome-header').boundingBox();
          const toolbarBox = await toolbar.boundingBox();
          expect(toolbarBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height);
        }
        if (evidence) await page.screenshot({ path: path.join(evidence, width + '-' + state + '-' + name + '-closed.png') });
        if (width < 600) await menu.tap(); else await menu.click();
        const nav = page.getByRole('navigation', { name: 'Site' });
        await expect(nav).toBeVisible();
        await expect(menu).toHaveAttribute('aria-expanded', 'true');
        await expect(nav.getByRole('link', { name: 'Artists' })).toHaveAttribute('href', '/artists');
        await expect(nav.getByRole('link', { name: 'Feed' })).toHaveAttribute('href', '/feed');
        await expect(nav.getByRole('link', { name: state === 'signed-in' ? 'Account' : 'Sign in' })).toBeVisible();
        if (state === 'signed-in') {
          const userId = await page.evaluate(() => (window as unknown as { Clerk?: { user?: { id: string } } }).Clerk?.user?.id);
          await expect(nav.getByRole('link', { name: 'Admin' })).toHaveCount(
            userId && userId === process.env.ADMIN_CLERK_USER_ID ? 1 : 0,
          );
        } else await expect(nav.getByRole('link', { name: 'Admin' })).toHaveCount(0);
        if (evidence) await page.screenshot({ path: path.join(evidence, width + '-' + state + '-' + name + '-open.png') });
        await page.keyboard.press('Escape');
        await expect(nav).toBeHidden();
        await expect(menu).toBeFocused();
        await menu.click();
        await page.locator('.chrome-home').click();
        await expect(nav).toBeHidden();
        await menu.click();
        await nav.getByRole('link', { name: 'Artists' }).click();
        await expect(page).toHaveURL(/\/artists$/);
        await expect(nav).toBeHidden();
        await expect(menu).toBeFocused();
        await menu.click();
        await nav.getByRole('link', { name: 'Feed' }).click();
        await expect(page).toHaveURL(/\/feed$/);
        await menu.click();
        await page.mouse.click(5, 700);
        await expect(nav).toBeHidden();
        await expect(menu).toBeFocused();
      }
      await page.getByRole('button', { name: 'Menu' }).click();
      const nav = page.getByRole('navigation', { name: 'Site' });
      if (state === 'signed-in') {
        const admin = nav.getByRole('link', { name: 'Admin' });
        if (await admin.count()) {
          await admin.click();
          await expect(page).toHaveURL(/\/admin$/);
          await page.getByRole('button', { name: 'Menu' }).click();
        }
        await nav.getByRole('link', { name: 'Workspace' }).click();
        await expect(page).toHaveURL(/\/workspace$/);
        await page.getByRole('button', { name: 'Menu' }).click();
        await nav.getByRole('link', { name: 'Account' }).click();
        await expect(page).toHaveURL(/\/account$/);
        await page.getByRole('button', { name: 'Menu' }).click();
        await nav.getByRole('button', { name: 'Sign out' }).click();
        await expect(page).toHaveURL(/\/$/);
        await page.getByRole('button', { name: 'Menu' }).click();
        await expect(nav.getByRole('link', { name: 'Sign in' })).toBeVisible();
      } else {
        await nav.getByRole('link', { name: 'Sign in' }).click();
        await expect(page).toHaveURL(/\/sign-in/);
      }
    }
    await context.close();
  }
});
