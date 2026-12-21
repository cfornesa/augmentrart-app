import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 800 }, permissions: ['camera'] });
    await page.goto(process.env.HAND_TEST_URL ?? 'http://localhost:4317/room');
    await page.getByRole('button', { name: 'Hand gesture guide' }).click();
    for (const title of ['Look', 'Move', 'Orbit', 'Zoom', 'Stop safely']) {
      await expect(page.getByRole('img', { name: title + ' hand illustration' })).toBeVisible();
      if (title !== 'Stop safely') await page.getByRole('button', { name: 'Next', exact: true }).click();
    }
    await page.getByRole('button', { name: 'Close guide' }).click();
    const start = page.getByRole('button', { name: 'Start camera', exact: true });
    if (!await start.isVisible()) await page.getByRole('button', { name: 'Piece controls' }).click();
    await start.click();
    await expect(page.locator('.room-camera-wall video')).toBeVisible();
    await expect.poll(() => page.locator('.room-camera-wall video').evaluate(v => (v as HTMLVideoElement).readyState)).toBeGreaterThan(1);
    let unblock!: () => void;
    const gate = new Promise<void>(resolve => { unblock = resolve; });
    await page.route('**/vendor/instruments/model.task', async route => { await gate; await route.continue(); });
    await page.getByRole('button', { name: 'Start hand navigation' }).click();
    await expect(page.getByText('PREPARING HAND STEERING')).toBeVisible();
    unblock();
    await expect(page.getByText('HAND STEERING READY')).toBeVisible({ timeout: 45000 });
    await page.getByRole('button', { name: 'Stop hand navigation' }).click();
    await expect(page.getByText('HAND STEERING READY')).toHaveCount(0);
    console.log(width + ' room feed, status and five guide visuals passed');
    await page.close();
  }
} finally { await browser.close(); }
