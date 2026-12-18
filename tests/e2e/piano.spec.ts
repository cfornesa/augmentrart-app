import { test, expect } from '@playwright/test';

test('piano, visit range and theremin share the piece range', async ({ page }) => {
  await page.route('**/api/pieces/piano-proof', route => route.fulfill({ json: { piece: {
    slug: 'piano-proof', title: 'Piano proof', description: 'Proof',
    artist: { slug: 'proof', name: 'Proof' },
    version: { htmlCode: '<div id="augmentrart-settings" data-instrument="synth" data-start-octave="2" data-octave-count="2"></div>',
      cssCode: '', generatedCode: "window.addEventListener('message',e=>{if(e.data?.type==='augmentrart:note')document.body.dataset.note=String(e.data.midi)})" }
  } } }));
  await page.goto('/piece/piano-proof');
  await page.getByRole('button', { name: 'Piano', exact: true }).click();
  const keys = page.locator('.instrument-key');
  await expect(keys).toHaveCount(25);
  await expect(keys.first()).toHaveAttribute('aria-label', 'C2');
  await expect(page.locator('.instrument-key--black').first()).toBeVisible();
  expect(await keys.first().boundingBox()).toMatchObject({ width: 44, height: 112 });
  if (page.viewportSize()!.width === 375) {
    expect(await page.locator('.instrument-scroll').evaluate(el => el.scrollWidth > el.clientWidth)).toBeTruthy();
    await page.locator('.instrument-scroll').evaluate(el => { el.scrollLeft = 100; });
    expect(await page.locator('.instrument-scroll').evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  }
  await page.keyboard.press('a');
  await expect(page.frameLocator('iframe').locator('body')).toHaveAttribute('data-note', '36');
  await page.getByLabel('Starting octave').selectOption('4');
  await page.getByLabel('Octave count').selectOption('3');
  await expect(keys).toHaveCount(37);
  await page.getByRole('button', { name: 'Theremin', exact: true }).click();
  const axis = page.getByLabel('Theremin pitch');
  await axis.fill('1');
  await expect(page.frameLocator('iframe').locator('body')).toHaveAttribute('data-note', '96');
  await axis.fill('0');
  await expect(page.frameLocator('iframe').locator('body')).toHaveAttribute('data-note', '60');
  await page.reload();
  await expect(page.getByLabel('Starting octave')).toHaveValue('4');
  await page.getByRole('button', { name: 'Clear range' }).click();
  await expect(page.getByLabel('Starting octave')).toHaveValue('2');
  await expect(page.getByLabel('Octave count')).toHaveValue('2');
  await page.getByRole('button', { name: 'Piano', exact: true }).click();
  await expect(keys).toHaveCount(25);
});

test('artist range saves through the manual and stub settings doors', async ({ page }) => {
  await page.goto('/workspace');
  await page.getByRole('button', { name: 'New piece' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Blank/ }).click();
  await expect(page).toHaveURL(/\/workspace\/piece\/[^/]+$/);
  const controls = page.getByRole('region', { name: 'Controls' });
  const start = controls.getByLabel('Starting octave');
  const count = controls.getByLabel('Octave count');
  await controls.getByLabel('Instrument', { exact: true }).selectOption('synth');
  await start.selectOption('2');
  await count.selectOption('4');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Saved as version' })).toBeVisible();
  await page.reload();
  await expect(start).toHaveValue('2');
  await expect(count).toHaveValue('4');
  await page.getByLabel('What should change').selectOption({ label: 'Settings' });
  await page.getByLabel('Describe the change').fill('[stub:control octave-count 3] Set three octaves.');
  await page.getByRole('button', { name: 'Change it' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Changed. Saved as version' })).toBeVisible();
  await page.reload();
  await expect(start).toHaveValue('2');
  await expect(count).toHaveValue('3');
});
