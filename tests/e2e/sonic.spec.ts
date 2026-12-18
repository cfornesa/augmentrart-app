import { test, expect } from '@playwright/test';

test('sonic settings and browser voice', async ({ page, browser }) => {
  let attrs = 'data-genre="ambient" data-scale="major" data-sonic-mode="step"';
  await page.route('**/api/pieces/sonic-proof', route => route.fulfill({ json: { piece: {
    slug: 'sonic-proof', title: 'Sonic proof', description: 'Proof', artist: { slug: 'proof', name: 'Proof' },
    version: { htmlCode: '<div id="augmentrart-settings" ' + attrs + '></div><p>Proof</p>', cssCode: '', generatedCode:
      "window.addEventListener('message',e=>{if(e.data?.type==='augmentrart:note')document.body.dataset.note=String(e.data.midi)})" }
  } } }));
  await page.goto('/piece/sonic-proof');
  await expect(page.getByRole('button', { name: 'Start sequence' })).toBeVisible();
  await page.getByRole('button', { name: 'Piano', exact: true }).click();
  await page.getByRole('button', { name: 'C', exact: true }).first().click();
  await expect(page.frameLocator('iframe').locator('body')).toHaveAttribute('data-note', '60');
  await page.getByRole('button', { name: 'Theremin', exact: true }).click();
  await page.getByRole('button', { name: 'D', exact: true }).first().click();
  await page.getByLabel('Your voice').selectOption('fmsynth');
  await page.reload();
  await expect(page.getByLabel('Your voice')).toHaveValue('fmsynth');
  await page.getByRole('button', { name: 'Theremin', exact: true }).click();
  await page.getByRole('button', { name: 'D', exact: true }).first().click();
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await otherPage.route('**/api/pieces/sonic-proof', async route => {
    await route.fulfill({ json: { piece: { slug: 'sonic-proof', title: 'Sonic proof', description: 'Proof',
      artist: { slug: 'proof', name: 'Proof' }, version: { htmlCode: '<div id="augmentrart-settings" data-genre="ambient"></div>', cssCode: '', generatedCode: '' } } } });
  });
  await otherPage.goto(new URL('/piece/sonic-proof', page.url()).href);
  await expect(otherPage.getByLabel('Your voice')).toHaveValue('');
  await other.close();
  await page.getByRole('button', { name: 'Clear voice' }).click();
  await expect(page.getByLabel('Your voice')).toHaveValue('');
  await page.getByRole('button', { name: 'Start sequence' }).click();
  await expect(page.getByRole('button', { name: 'Stop sequence' })).toBeVisible();
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Start sequence' })).toBeVisible();
});

test('ambient gesture and unbound pieces do not load the engine', async ({ page }) => {
  let html = '<div id="augmentrart-settings" data-genre="ambient" data-sonic-mode="ambient"></div>';
  await page.route('**/api/pieces/sonic-proof', route => route.fulfill({ json: { piece: {
    slug: 'sonic-proof', title: 'Sonic proof', description: 'Proof', artist: { slug: 'proof', name: 'Proof' },
    version: { htmlCode: html, cssCode: '', generatedCode: '' }
  } } }));
  const requests: string[] = [];
  page.on('request', request => { if (request.url().includes('/vendor/instruments/')) requests.push(request.url()); });
  await page.goto('/piece/sonic-proof');
  await expect(page.getByRole('button', { name: 'Start sequence' })).toBeVisible();
  await page.getByRole('button', { name: 'Start sequence' }).click();
  await expect(page.getByRole('button', { name: 'Stop sequence' })).toBeVisible();
  await page.getByRole('button', { name: 'Stop sequence' }).click();
  html = '<p>Unbound</p>';
  requests.length = 0;
  await page.reload();
  await expect(page.getByRole('button', { name: 'Piano', exact: true })).toHaveCount(0);
  await expect(page.frameLocator('iframe').locator('body')).toBeVisible();
  await page.waitForTimeout(600);
  expect(requests).toEqual([]);
});
