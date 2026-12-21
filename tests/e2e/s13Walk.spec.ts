import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';

for (const width of [375, 1280]) {
  test(`view captures and controls at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/room');
    const scene = page.locator('.room-scene');
    await expect(page.locator('.room-slot').first()).toBeVisible();
    await page.waitForTimeout(1500);
    const sceneBox = await scene.boundingBox();
    const title = await page.locator('.room-slot__open').first().boundingBox();
    const slot = await page.locator('.room-slot__surface').first().boundingBox();
    const [room] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Take screenshot' }).click()]);
    const roomPng = await fs.readFile((await room.path())!);
    expect([roomPng.readUInt32BE(16), roomPng.readUInt32BE(20)]).toEqual([Math.round(sceneBox!.width), Math.round(sceneBox!.height)]);
    // Read the downloaded pixels in the visible title and frame, rather than only checking the download.
    const regions = [title!, slot!].map(box => ({ x: box.x - sceneBox!.x, y: box.y - sceneBox!.y, width: box.width, height: box.height }));
    const colors = await page.evaluate(async ({ png, regions }) => {
      const image = new Image(); image.src = 'data:image/png;base64,' + png; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
      const ctx = canvas.getContext('2d')!; ctx.drawImage(image, 0, 0);
      return regions.map(r => {
        const x = Math.max(0, Math.round(r.x)), y = Math.max(0, Math.round(r.y));
        const w = Math.min(image.width - x, Math.round(r.width)), h = Math.min(image.height - y, Math.round(r.height));
        if (w <= 0 || h <= 0) return 0;
        const data = ctx.getImageData(x, y, w, h).data, values = new Set<string>();
        for (let i = 0; i < data.length; i += 16) values.add(`${data[i]},${data[i+1]},${data[i+2]}`);
        return values.size;
      });
    }, { png: roomPng.toString('base64'), regions });
    expect(colors[0]).toBeGreaterThan(5); expect(colors[1]).toBeGreaterThan(20);
    await page.goto('/piece/tidal-orbit');
    const frame = page.locator('iframe').first(); await expect(frame).toBeVisible();
    const bounds = await frame.boundingBox();
    const [piece] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Take screenshot' }).click()]);
    const png = await fs.readFile((await piece.path())!);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([Math.round(bounds!.width), Math.round(bounds!.height)]);
    await expect(page.locator('.embed-code button').first()).toHaveText('Copy embed code');
    await expect(page.getByRole('button', { name: 'Copy page link' })).toBeVisible();
    await page.route('**/api/pieces?*', async route => {
      const response = await route.fetch(), data = await response.json();
      data.pieces.forEach((p: { thumbnailUrl: string }) => { p.thumbnailUrl = 'data:image/png;base64,' + png.toString('base64'); });
      await route.fulfill({ json: data });
    });
    await page.goto('/room/image/tidal-orbit');
    const forward = page.getByRole('button', { name: 'Forward', exact: true }); await expect(forward).toBeVisible();
    const box = (await forward.boundingBox())!;
    const walls = page.locator('.image-room__walls'), before = await walls.getAttribute('style');
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(walls).not.toHaveAttribute('style', before!);
  });
}
