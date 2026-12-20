import { test, expect, type Page } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';

const slug = 'instrument-proof';
const file = '/files/' + 'a'.repeat(32);
const base = { slug, title: 'Instrument proof', description: 'Test artwork', artist: { slug: 'proof', name: 'Proof' },
  updatedAt: '2026-01-01T00:00:00Z', thumbnailUrl: null };
async function fixture(page: Page, settings: string) {
  await page.addInitScript(() => {
    const log: string[] = [];
    (window as unknown as { audioLog: string[] }).audioLog = log;
    HTMLMediaElement.prototype.play = function () { log.push('play:' + this.loop + ':' + this.muted + ':' + this.volume); return Promise.resolve(); };
    HTMLMediaElement.prototype.pause = function () { log.push('pause'); };
  });
  await page.route('**/api/pieces?**', route => route.fulfill({ json: { pieces: [base], total: 1, limit: 100, offset: 0 } }));
  await page.route('**/api/pieces/' + slug, route => route.fulfill({ json: { piece: { ...base, version: {
    htmlCode: '<div id="augmentrart-settings" ' + settings + '></div><p>Proof</p>', cssCode: '', generatedCode: "window.addEventListener('message',e=>{if(e.data?.type==='augmentrart:note'&&e.data.on)document.body.dataset.midi=String(e.data.midi)})"
  } } } }));
}
async function log(page: Page) {
  return page.evaluate(() => (window as unknown as { audioLog: string[] }).audioLog);
}
async function walk(page: Page) {
  await fixture(page, 'data-instrument="synth" data-recurring-audio="' + file + '"');
  await page.goto('/room');
  await page.getByRole('button', { name: 'Piece controls' }).click();
  await expect(page.getByRole('button', { name: 'Piano', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Theremin', exact: true })).toBeVisible();
  expect((await log(page)).filter(entry => entry.startsWith('play:'))).toEqual([]);
  await page.getByRole('checkbox', { name: 'Sound engine' }).check();
  await expect.poll(() => log(page)).toContain('play:true:false:0.7');
  await page.getByRole('button', { name: 'Piano', exact: true }).click();
  await expect(page.locator('.instrument-key').first()).toBeVisible();
  await page.locator('.instrument-key').first().click();
  await page.getByLabel('Starting octave').selectOption('3');
  await page.locator('.instrument-key').first().click();
  await expect(page.frameLocator('.room-slot iframe').locator('body')).toHaveAttribute('data-midi', '48');
  await page.getByRole('slider', { name: 'Volume' }).fill('0.3');
  await expect.poll(() => log(page)).toContain('play:true:false:0.3');
  await page.getByRole('checkbox', { name: 'Mute', exact: true }).check();
  await expect.poll(async () => (await log(page)).at(-1)).toBe('pause');
  await page.getByRole('button', { name: 'View slideshow' }).click();
  const dialog = page.getByRole('dialog', { name: 'Artwork full view' });
  await expect(dialog.getByRole('button', { name: 'Theremin', exact: true })).toBeVisible();
  await expect(dialog.getByLabel('Starting octave')).toHaveValue('3');
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect.poll(() => log(page)).toContain('pause');
  await page.goto('/piece/' + slug);
  await expect(page.getByRole('button', { name: 'Sound engine off' })).toBeVisible();
}
test.describe('signed out room instruments', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('instrument and looping sound lifecycle', async ({ page }) => { await walk(page); });
  test('hidden and absent instruments', async ({ page }) => {
    await fixture(page, 'data-instrument="synth" data-exhibit-piano="hide"');
    await page.goto('/room');
    await page.getByRole('button', { name: 'Piece controls' }).click();
    await expect(page.getByRole('button', { name: 'Theremin', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Piano', exact: true })).toHaveCount(0);
    await page.unroute('**/api/pieces/' + slug);
    await page.route('**/api/pieces/' + slug, route => route.fulfill({ json: { piece: { ...base, version: { htmlCode: '<p>Art</p>', cssCode: '', generatedCode: '' } } } }));
    await page.reload();
    await expect(page.frameLocator('.room-slot iframe').getByText('Art')).toBeVisible();
    await page.getByRole('button', { name: 'Piece controls' }).click();
    await expect(page.getByRole('button', { name: 'Theremin', exact: true })).toHaveCount(0);
    expect((await log(page)).filter(entry => entry.startsWith('play:'))).toEqual([]);
  });
});
test.describe('signed in room instruments', () => {
  test.use({ storageState: async ({}, use, info) => {
    await use(path.join(os.tmpdir(), 'augmentrart-app-e2e-auth-state-' + info.project.name + '.json'));
  } });
  test('instrument and looping sound lifecycle', async ({ page }) => { await walk(page); });
});

test('artist wall uses the shared instrument slot and stops looping on close', async ({ page }) => {
  await fixture(page, 'data-instrument="synth" data-recurring-audio="' + file + '"');
  await page.route('**/api/artists/proof?**', route => route.fulfill({ json: {
    artist: { slug: 'proof', name: 'Proof', bio: '' }, pieces: [base]
  } }));
  await page.goto('/artist/proof/wall');
  await page.getByRole('button', { name: 'Open Instrument proof' }).click();
  const dialog = page.getByRole('dialog', { name: 'Artwork full view' });
  await expect(dialog.locator('.room-control-slot--instrument').getByRole('button', { name: 'Theremin' })).toBeVisible();
  expect((await log(page)).filter(entry => entry.startsWith('play:'))).toEqual([]);
  await dialog.getByRole('button', { name: 'Sound engine off' }).click();
  await expect.poll(() => log(page)).toContain('play:true:false:0.7');
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect.poll(() => log(page)).toContain('pause');
});
