import { expect, test, type Page } from '@playwright/test';

// The sky reads the device once; pin it so a weak test machine does not change the answer.
async function device(page: Page, memory = 8) {
  await page.addInitScript((value) => {
    Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => value, configurable: true });
    Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => 8, configurable: true });
  }, memory);
}

const sky = (page: Page) => page.locator('.sky');
const canvas = (page: Page) => page.locator('.sky canvas');

async function pose(page: Page) {
  return page.evaluate(() => ['.sky__grid', '.sky__disc', '.sky__wash--1']
    .map((selector) => getComputedStyle(document.querySelector(selector)!).transform));
}

async function running(page: Page) {
  return page.evaluate(() => document.getAnimations().filter((animation) =>
    animation.playState === 'running'
    && ((animation.effect as KeyframeEffect).target as Element | null)?.closest('.sky')).length);
}

async function openMenu(page: Page) {
  const menu = page.getByRole('button', { name: 'Menu' });
  if (await menu.isVisible()) await menu.click();
}

test('the sky turns behind the page and draws a shooting star', async ({ page }) => {
  await device(page);
  await page.goto('/');
  await expect(sky(page)).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.sky__star')).toHaveCount(28);
  await expect(canvas(page)).toHaveCount(1);
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const before = await pose(page);
  await page.waitForTimeout(1500);
  const after = await pose(page);
  after.forEach((value, index) => expect(value).not.toBe(before[index]));
  // The first star starts after six seconds.
  await expect.poll(() => canvas(page).evaluate((element: HTMLCanvasElement) =>
    element.getContext('2d')!.getImageData(0, 0, element.width, element.height).data.some((v) => v !== 0)),
  { timeout: 12_000 }).toBe(true);
});

test('reduced motion stills the sky and makes no canvas', async ({ page }) => {
  await device(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(sky(page)).toBeAttached();
  await expect(canvas(page)).toHaveCount(0);
  const before = await pose(page);
  await page.waitForTimeout(800);
  expect(await pose(page)).toEqual(before);
  expect(await running(page)).toBe(0);
});

test('a low-memory device keeps washes, grid and disc still and makes no canvas', async ({ page }) => {
  await device(page, 4);
  await page.goto('/');
  await expect(page.locator('.sky__star')).toHaveCount(14);
  await expect(canvas(page)).toHaveCount(0);
  const before = await pose(page);
  await page.waitForTimeout(800);
  expect(await pose(page)).toEqual(before);
  for (const part of ['.sky__wash--1', '.sky__wash--2', '.sky__wash--3', '.sky__grid', '.sky__disc']) {
    await expect(page.locator(part)).toHaveCSS('animation-name', 'none');
  }
});

test('Pause sky is last in the menu, stills everything and is remembered', async ({ page }) => {
  await device(page);
  await page.goto('/');
  await openMenu(page);
  const nav = page.getByRole('navigation', { name: 'Site' });
  const names = await nav.locator('a, button').allTextContents();
  expect(names.slice(0, 2)).toEqual(['Artists', 'Feed']);
  expect(names.at(-1)).toBe('Pause sky');
  const pause = nav.getByRole('switch', { name: 'Pause sky' });
  await expect(pause).toHaveAttribute('aria-checked', 'false');
  await pause.press('Enter');
  await expect(pause).toHaveAttribute('aria-checked', 'true');
  await expect(pause).toBeFocused();
  await expect(canvas(page)).toHaveCount(0);
  await expect.poll(() => running(page)).toBe(0);
  await page.reload();
  await expect(sky(page)).toHaveAttribute('data-frozen', 'true');
  await expect.poll(() => running(page)).toBe(0);
  await openMenu(page);
  await pause.click();
  await expect(canvas(page)).toHaveCount(1);
  await expect.poll(() => running(page)).toBeGreaterThan(0);
});

test('a hidden tab pauses the sky', async ({ page }) => {
  await device(page);
  await page.goto('/');
  await expect(canvas(page)).toHaveCount(1);
  const show = (state: string) => page.evaluate((value) => {
    Object.defineProperty(document, 'visibilityState', { get: () => value, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, state);
  await show('hidden');
  await expect(canvas(page)).toHaveCount(0);
  await expect.poll(() => running(page)).toBe(0);
  await show('visible');
  await expect(canvas(page)).toHaveCount(1);
});

test('the sky holds still behind a running piece', async ({ page }) => {
  await device(page);
  await page.goto('/piece/tidal-orbit');
  await expect(page.locator('iframe[title="Tidal Orbit"]')).toBeVisible();
  await expect(sky(page)).toHaveAttribute('data-frozen', 'true');
  await expect(canvas(page)).toHaveCount(0);
  await expect.poll(() => running(page)).toBe(0);
  await page.getByRole('link', { name: /Back to the universe/ }).click();
  await expect(canvas(page)).toHaveCount(1);
  await expect.poll(() => running(page)).toBeGreaterThan(0);
});

test('admin, embed and opaque views have no sky and no pause switch', async ({ page }) => {
  await device(page);
  for (const route of ['/admin', '/embed/tidal-orbit', '/room', '/room/image/tidal-orbit', '/view/tidal-orbit',
    '/artist/mira-sol/wall', '/?embed=1']) {
    await page.goto(route);
    await expect(page.locator('#root > *').first(), route).toBeAttached();
    await expect(sky(page), route).toHaveCount(0);
    await expect(page.getByRole('switch', { name: 'Pause sky', includeHidden: true }), route).toHaveCount(0);
    await expect(page.locator('html'), route).not.toHaveClass(/sky-on/);
  }
  await page.goto('/artists');
  await expect(sky(page)).toHaveCount(1);
});
