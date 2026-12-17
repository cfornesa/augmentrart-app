import { test, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { portableAssets } from '../../src/server/instrumentAssets.js';
import { buildPieceDownload } from '../../src/core/pieceDownload.js';

const evidence = process.env.INSTRUMENT_EVIDENCE_DIR || '/private/tmp/augmentrart-s8-09-evidence';
function piece(kind: string, binding = true) {
  return { slug: 'instrument-proof', title: 'Instrument proof', description: 'Local proof',
    artist: { slug: 'proof', name: 'Proof' }, version: {
      htmlCode: `<div id="augmentrart-settings" data-piece-kind="${kind}" ${binding ? 'data-instrument="synth" data-camera-overlay="on" data-hand-motion="on"' : ''}></div><p>Instrument proof</p>`,
      cssCode: '', generatedCode: "window.addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='augmentrart:hand')document.body.dataset.hand=String(e.data.present);if(e.source===parent&&e.data?.type==='augmentrart:note')document.body.dataset.note=String(e.data.midi)})"
    } };
}

test('instrument views, refusal, load rule and offline downloads', async ({ page, context }, info) => {
  await mkdir(evidence, { recursive: true });
  const version = piece('2d').version;
  const base = { title: 'Proof', version, view: 'regular' as const, pieceUrl: 'http://localhost/piece/instrument-proof' };
  await writeFile(`${evidence}/download-small.html`, buildPieceDownload(base));
  await writeFile(`${evidence}/download-engine.html`, buildPieceDownload({ ...base, instrumentAssets: await portableAssets() }));
  const width = page.viewportSize()!.width;
  let fixture = piece('2d');
  await page.route('**/api/pieces/instrument-proof', route => route.fulfill({ json: { piece: fixture } }));
  await context.grantPermissions(['camera']);
  for (const form of ['regular', 'standalone', 'gallery', 'world'] as const) {
    fixture = piece(form === 'world' ? '3d' : '2d');
    const path = form === 'regular' ? '/piece/instrument-proof' : '/view/instrument-proof' + (form === 'standalone' ? '' : '?form=immersive');
    await page.goto(path);
    await page.getByRole('button', { name: 'Start camera' }).click();
    await expect(page.getByRole('button', { name: 'Stop camera' })).toBeVisible();
    await expect(page.frameLocator('iframe').first().locator('body')).toHaveAttribute('data-hand', /true|false/);
    await page.getByRole('button', { name: 'Piano', exact: true }).click();
    await page.getByRole('button', { name: 'C', exact: true }).first().click();
    await expect(page.frameLocator('iframe').first().locator('body')).toHaveAttribute('data-note', '60');
    await page.getByRole('button', { name: 'Theremin', exact: true }).click();
    await page.getByRole('button', { name: 'D', exact: true }).click();
    await page.getByRole('button', { name: 'Sound on' }).click();
    await expect(page.getByRole('button', { name: 'Sound off' })).toBeVisible();
    await page.getByRole('slider', { name: 'Volume' }).fill('0.3');
    await page.getByRole('button', { name: 'Sound off' }).click();
    await page.screenshot({ path: `${evidence}/${width}-${form}.png` });
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    await expect(page.locator('video')).toHaveCount(0);
  }
  fixture = piece('2d', false);
  const network: string[] = [];
  const record = (request: { url(): string }) => {
    const url = new URL(request.url()); url.search = ''; url.hash = ''; network.push(url.href);
  };
  page.on('request', record);
  await page.goto('/piece/instrument-proof');
  await expect(page.getByText('Instrument proof', { exact: true }).first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(network.filter(url => url.includes('/vendor/instruments/'))).toEqual([]);
  await writeFile(`${evidence}/${width}-no-binding-network.json`, JSON.stringify(network, null, 2));
  page.off('request', record);
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Denied', 'NotAllowedError'); };
  });
  fixture = piece('2d');
  await page.goto('/piece/instrument-proof');
  await page.getByRole('button', { name: 'Start camera' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Camera unavailable' })).toBeVisible();
  await page.getByRole('button', { name: 'Piano', exact: true }).click();
  await page.getByRole('button', { name: 'C', exact: true }).first().click();
  await page.keyboard.press('s');
  await context.setOffline(true);
  for (const form of ['small', 'engine']) {
    await page.goto(`file://${evidence}/download-${form}.html`);
    if (form === 'engine') {
      await page.getByRole('button', { name: 'Start camera' }).click();
      // The refusal override applies to this page too.
      await expect(page.getByRole('status').filter({ hasText: 'Camera unavailable' })).toBeVisible();
      await page.getByRole('button', { name: 'Piano', exact: true }).click();
      await page.getByRole('button', { name: 'C', exact: true }).first().click();
    } else await expect(page.getByRole('button', { name: 'Piano', exact: true })).toHaveCount(0);
  }
  const offline = await context.newPage();
  await offline.goto(`file://${evidence}/download-engine.html`);
  await offline.getByRole('button', { name: 'Start camera' }).click();
  await expect(offline.getByRole('button', { name: 'Stop camera' })).toBeVisible();
  await offline.frameLocator('iframe').locator('body').evaluate(body => {
    window.addEventListener('message', e => { if (e.data?.type === 'augmentrart:hand') body.dataset.tracked = 'yes'; });
  });
  await expect(offline.frameLocator('iframe').locator('body')).toHaveAttribute('data-tracked', 'yes');
  await offline.getByRole('button', { name: 'Piano', exact: true }).click();
  await offline.getByRole('button', { name: 'C', exact: true }).first().click();
  await offline.getByRole('button', { name: 'Stop', exact: true }).click();
  await offline.close();
  await context.setOffline(false);
});
