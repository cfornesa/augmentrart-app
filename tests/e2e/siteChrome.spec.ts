import { test, expect } from '@playwright/test';
import { clerk, clerkSetup } from '@clerk/testing/playwright';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const widths = [375, 768, 1280, 1920];
const routes = ['/', '/piece/tidal-orbit', '/room', '/artist/mira-sol/wall'];

type Box = { x: number; y: number; width: number; height: number };

function intersects(a: Box, b: Box) {
  return a.x < b.x + b.width && b.x < a.x + a.width
    && a.y < b.y + b.height && b.y < a.y + a.height;
}

function expectSeparate(a: Box, b: Box, width: number) {
  expect(intersects(a, b), `Overlapping boxes at ${width}px: ${JSON.stringify([a, b])}`).toBe(false);
}

test('site chrome menu and layout walk', async ({ browser }) => {
  const emailAddress = process.env.E2E_CLERK_USER_EMAIL;
  if (!emailAddress) throw new Error('Clerk test user is required');
  await clerkSetup();
  const evidence = process.env.CHROME_EVIDENCE_DIR;
  if (evidence) await mkdir(evidence, { recursive: true });
  for (const width of widths) {
    const narrow = width < 860;
    const context = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: width === 375 });
    const page = await context.newPage();
    const menu = page.getByRole('button', { name: 'Menu' });
    const nav = page.getByRole('navigation', { name: 'Site' });
    const open = async () => { if (narrow) await menu.click(); };
    for (const state of ['signed-out', 'signed-in']) {
      if (state === 'signed-in') {
        await page.goto('/');
        await clerk.signIn({ page, emailAddress });
      }
      for (const route of routes) {
        await page.goto(route);
        if (narrow) {
          await expect(menu).toBeVisible();
          await expect(menu).toHaveAttribute('aria-expanded', 'false');
          await expect(nav).toBeHidden();
        } else {
          await expect(menu).toBeHidden();
          await expect(nav).toBeVisible();
        }
        await open();
        await expect(nav).toBeVisible();
        const names = ['Artists', 'Feed', ...(state === 'signed-in' ? ['Workspace', 'Account'] : ['Sign in'])];
        for (const name of names) {
          await expect(nav.getByRole('link', { name, exact: true })).toBeVisible({ timeout: 20000 });
        }
        if (state === 'signed-in') {
          await expect(nav.getByRole('button', { name: 'Sign out' })).toBeVisible();
          const userId = await page.evaluate(() => (window as unknown as { Clerk?: { user?: { id: string } } }).Clerk?.user?.id);
          await expect(nav.getByRole('link', { name: 'Admin' })).toHaveCount(
            userId && userId === process.env.ADMIN_CLERK_USER_ID ? 1 : 0,
          );
        } else await expect(nav.getByRole('link', { name: 'Admin' })).toHaveCount(0);
        const header = await page.locator('.chrome-header').boundingBox();
        const home = await page.locator('.chrome-home').boundingBox();
        const navBox = await nav.boundingBox();
        const edge = narrow ? await menu.boundingBox() : navBox;
        const viewport = await page.evaluate(() => document.documentElement.clientWidth);
        expect(home!.x).toBe(0);
        expect(edge!.x + edge!.width).toBe(viewport);
        if (narrow) {
          const toggle = await menu.boundingBox();
          expectSeparate(home!, toggle!, width);
          expect(navBox!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
          expect(navBox!.x).toBeGreaterThanOrEqual(0);
          expect(navBox!.x + navBox!.width).toBeLessThanOrEqual(width);
        } else {
          expectSeparate(home!, navBox!, width);
          expect(navBox!.y).toBeGreaterThanOrEqual(header!.y);
          expect(navBox!.y + navBox!.height).toBeLessThanOrEqual(header!.y + header!.height);
          const itemBoxes: Box[] = [];
          for (const item of await nav.locator('a, button').all()) {
            await expect(item).toHaveCSS('border-top-style', 'solid');
            const box = (await item.boundingBox())!;
            expect(box.x).toBeGreaterThanOrEqual(0);
            expect(box.x + box.width).toBeLessThanOrEqual(width);
            expect(box.y).toBeGreaterThanOrEqual(0);
            expect(box.y + box.height).toBeLessThanOrEqual(800);
            expectSeparate(home!, box, width);
            for (const previous of itemBoxes) expectSeparate(previous, box, width);
            itemBoxes.push(box);
          }
        }
        if (route === '/room' || route.includes('/wall')) {
          const toolbar = await page.locator('.room-toolbar').first().boundingBox();
          expect(toolbar!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
        }
        if (evidence) await page.screenshot({ path: path.join(evidence, width + '-' + state + '-' + routes.indexOf(route) + '.png') });
        if (narrow) {
          await page.keyboard.press('Escape');
          await expect(nav).toBeHidden();
          await expect(menu).toBeFocused();
          await open();
        }
        await nav.getByRole('link', { name: 'Artists' }).click();
        await expect(page).toHaveURL(/\/artists$/);
        await open();
        await nav.getByRole('link', { name: 'Feed' }).click();
        await expect(page).toHaveURL(/\/feed$/);
      }
      await open();
      if (state === 'signed-in') {
        const admin = nav.getByRole('link', { name: 'Admin' });
        if (await admin.count()) {
          await admin.click();
          await expect(page).toHaveURL(/\/admin$/);
          await open();
        }
        await nav.getByRole('link', { name: 'Workspace' }).click();
        await expect(page).toHaveURL(/\/workspace$/);
        await open();
        await nav.getByRole('link', { name: 'Account' }).click();
        await expect(page).toHaveURL(/\/account$/);
        await open();
        await nav.getByRole('button', { name: 'Sign out' }).click();
        await expect(page).toHaveURL(/\/$/);
        await open();
        await expect(nav.getByRole('link', { name: 'Sign in' })).toBeVisible();
      } else {
        await nav.getByRole('link', { name: 'Sign in' }).click();
        await expect(page).toHaveURL(/\/sign-in/);
      }
    }
    await context.close();
  }
});
