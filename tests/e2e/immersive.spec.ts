import { expect, test } from '@playwright/test';

const artist = { slug: 'artist', name: 'Artist' };
const image = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="red"/></svg>');
const base = { slug: 'sample', title: 'Sample', description: '', artist, updatedAt: '', thumbnailUrl: image };

test.beforeEach(async ({ page }) => {
  await page.route('**/api/pieces**', async route => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/pieces') {
      await route.fulfill({ json: { pieces: [base], total: 1, limit: 100, offset: 0 } });
    } else {
      const world = url.pathname.endsWith('/world');
      await route.fulfill({ json: { piece: { ...base, slug: world ? 'world' : 'sample', version: {
        versionNumber: 1, htmlCode: world ? '<a-scene></a-scene><script>document.querySelector("a-scene").camera={el:{hasAttribute:()=>false,object3D:{position:{x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}},rotation:{x:0,y:0}}}};</script>' : '<p>Art</p>',
        cssCode: '', generatedCode: '',
      } } } });
    }
  });
});

for (const form of ['gallery', 'world', 'image'] as const) {
  test(form + ' exposes working scheme controls', async ({ page }) => {
    await page.goto(form === 'image' ? '/room/image/sample' : '/view/' + (form === 'world' ? 'world' : 'sample') + '?form=immersive');
    const surface = page.locator(form === 'image' ? '.image-room__scene' : form === 'world' ? '.immersive-world' : '.immersive-gallery');
    await expect(surface).toBeVisible();
    await expect(page.getByRole('link', { name: form === 'image' ? 'Back to room' : 'Back to piece' })).toBeVisible();
    await expect(page.getByRole('button', { name: /VR|headset|float/i })).toHaveCount(0);
    const zoom = page.getByRole('slider', { name: 'Zoom' });
    await zoom.fill('0.8');
    await expect(zoom).toHaveValue('0.8');
    const art = page.locator(form === 'image' ? '.image-room__walls' : '.gallery-room');
    const before = form !== 'world' ? await art.getAttribute('style') : null;
    for (const name of ['Forward', 'Left', 'Right', 'Back']) await page.getByRole('button', { name, exact: true }).click();
    if (form === 'world') {
      const scene = page.frameLocator('.immersive-world iframe').locator('a-scene');
      const z = () => scene.evaluate(el => (el as unknown as { camera: { el: { object3D: { position: { z: number } } } } }).camera.el.object3D.position.z);
      await page.waitForTimeout(150); // Let the frame consume the preceding cross presses.
      const initial = await z();
      await page.getByRole('button', { name: 'Forward', exact: true }).click();
      await expect.poll(z).toBeLessThan(initial);
      await surface.focus();
      await page.keyboard.down('ArrowUp');
      await expect.poll(z).toBeLessThan(initial - .05);
      await page.keyboard.up('ArrowUp');
    }
    if (form === 'gallery') {
      await page.getByRole('button', { name: 'Open artwork full view' }).click();
      await expect(page.getByRole('dialog', { name: 'Artwork full view' })).toBeVisible();
      await page.getByRole('button', { name: 'Close artwork' }).click();
    }
    if (form === 'image') {
      await page.getByRole('button', { name: 'Right', exact: true }).click();
      expect(await art.getAttribute('style')).not.toBe(before);
    }
    if (form === 'gallery') {
      await page.getByRole('button', { name: 'Forward', exact: true }).click();
      expect(await art.getAttribute('style')).not.toBe(before);
    }
    const panel = page.getByRole('button', { name: form === 'image' ? 'Image controls' : 'Piece controls' });
    await panel.click();
    await page.getByRole('button', { name: 'Reset view' }).click();
    await expect(zoom).toHaveValue('0.5');
    if (form === 'image') {
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Take screenshot' }).click();
      expect((await download).suggestedFilename()).toBe('sample.png');
      await page.getByRole('button', { name: 'Embed code' }).click();
      await expect(page.getByRole('textbox')).toHaveValue(/room\/image\/sample/);
    } else {
      await expect(page.getByRole('button', { name: 'Take screenshot' })).toBeVisible();
    }
    await page.keyboard.press('Escape');
    await surface.focus();
    await page.keyboard.press('ArrowRight');
  });
}
