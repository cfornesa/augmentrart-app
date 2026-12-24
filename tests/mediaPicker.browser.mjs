import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const auth = {
  name: 'test-auth', enforce: 'pre',
  resolveId(id) { if (id === '@clerk/react') return '\0test-auth'; },
  load(id) { if (id === '\0test-auth') return 'const getToken = async () => "test"; export function useAuth() { return { getToken, isLoaded: true, isSignedIn: true }; }'; },
};
const server = await createServer({ configFile: false, plugins: [auth, react()], server: { host: '127.0.0.1', port: 0 } });
await server.listen();
const base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch();
const shots = process.env.MEDIA_PICKER_SHOTS || '/private/tmp/augmentrart-s14-02-shots';
await mkdir(shots, { recursive: true });
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.on('pageerror', error => console.error(error));
    await page.route('**/workspace/piece/test*', route => route.fulfill({ contentType: 'text/html',
      body: '<link rel="stylesheet" href="/src/web/styles.css"><div id="root"></div><script type="module">import Refresh from "/@react-refresh"; Refresh.injectIntoGlobalHook(window); window.$RefreshReg$ = () => {}; window.$RefreshSig$ = () => type => type; window.__vite_plugin_react_preamble_installed__ = true; import("/tests/mediaPicker.browser.tsx");</script>' }));
    await page.route('**/files/**', route => route.fulfill({ contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56"><rect width="56" height="56" fill="#47759b"/><ellipse cx="28" cy="29" rx="20" ry="11" fill="#eee"/></svg>' }));
    await page.goto(base + '/workspace/piece/test');
    const open = page.getByRole('button', { name: 'Add media' });
    await expect(open).toBeVisible();
    await open.focus();
    await page.keyboard.press('Enter');
    const picker = page.getByRole('region', { name: 'Media' });
    await expect(picker).toBeVisible();
    await expect(picker.getByText('1 file waits for confirm.')).toBeVisible();
    await expect(picker.getByText('draft.png')).toHaveCount(0);
    await expect(picker.getByText('sound.wav')).toHaveCount(0);
    await picker.getByRole('button', { name: 'Add Moon' }).focus();
    await page.keyboard.press('Enter');
    await expect(picker.getByRole('alert')).toHaveText('Moon is a 3D model, and this piece is 2D. Set Piece kind to 3D, save, then add it.');
    await expect(page.getByLabel('HTML code')).toHaveValue('<h1>Flat</h1>');
    const sizes = await picker.locator('button, a').evaluateAll(nodes => nodes.map(node => {
      const r = node.getBoundingClientRect(); return [r.width, r.height];
    }));
    if (sizes.some(([w, h]) => w < 44 || h < 44)) throw new Error('Small target: ' + JSON.stringify(sizes));
    await picker.screenshot({ path: shots + '/picker-' + width + '.png' });
    await picker.getByRole('button', { name: 'Add Cloud' }).focus();
    await page.keyboard.press('Space');
    await picker.getByLabel('What is it for?').fill('Sky');
    const behind = picker.getByRole('radio', { name: 'Behind the piece for Cloud' });
    await behind.focus(); await page.keyboard.press('Space');
    await picker.getByRole('button', { name: 'Top left for Cloud' }).focus();
    await page.keyboard.press('Enter');
    await picker.getByRole('button', { name: 'Right 5% for Cloud', exact: true }).focus();
    await page.keyboard.press('Enter');
    await picker.getByRole('radio', { name: 'Background for Cloud', exact: true }).focus();
    await page.keyboard.press('Space');
    await expect(picker.getByRole('radio', { name: 'Show whole picture for Cloud' })).toBeChecked();
    await picker.getByRole('radio', { name: 'Fill the frame for Cloud' }).focus();
    await page.keyboard.press('Space');
    const picture = page.frameLocator('iframe[title="Piece preview"]').locator('img[data-media-id]');
    await expect(picture).toHaveCSS('object-fit', 'cover');
    const targets = await picker.locator('button, a, .media-picker__radio').evaluateAll(nodes => nodes.map(node => {
      const r = node.getBoundingClientRect(); return [r.width, r.height];
    }));
    if (targets.some(([w, h]) => w < 44 || h < 44)) throw new Error('Small placement target: ' + JSON.stringify(targets));
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Saved as version' })).toBeVisible();
    const inserted = await page.getByLabel('HTML code').inputValue();
    await picker.getByRole('button', { name: 'Remove Cloud from list' }).click();
    await expect(page.getByLabel('HTML code')).toHaveValue(inserted);
    await page.getByLabel('Piece kind', { exact: true }).selectOption('3d');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Saved as version' })).toBeVisible();
    await picker.getByRole('button', { name: 'Add Moon' }).click();
    await picker.getByLabel('What is it for?').fill('Moon surface');
    await page.getByLabel('Piece kind', { exact: true }).selectOption('2d');
    const before = await page.getByLabel('HTML code').inputValue();
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(picker.getByRole('alert')).toBeVisible();
    await expect(page.getByLabel('HTML code')).toHaveValue(before);
    await expect(picker.getByLabel('What is it for?')).toHaveValue('Moon surface');
    await page.getByLabel('Piece kind', { exact: true }).selectOption('3d');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Saved as version' })).toBeVisible();
    await picker.getByRole('button', { name: 'Add Cloud' }).click();
    await picker.getByRole('button', { name: 'Send back Cloud' }).click();
    await expect(picker.getByRole('list', { name: 'Selected media' }).getByRole('listitem').first()).toContainText('Cloud');
    const withCloud = await page.getByLabel('HTML code').inputValue();
    await picker.getByRole('button', { name: 'Remove Cloud from list' }).click();
    await expect(page.getByLabel('HTML code')).toHaveValue(withCloud);
    console.log(width + 'px: keyboard open/refusal, 44px targets, intent, removal, and save refusal preserved');
    await page.goto(base + '/workspace/piece/test?long');
    await page.getByRole('button', { name: 'Add media' }).click();
    const longPicker = page.getByRole('region', { name: 'Media' });
    await expect(longPicker.getByText('1 file waits for confirm.')).toBeVisible();
    await expect(longPicker.getByText('501 matching files')).toBeVisible();
    await longPicker.getByRole('button', { name: 'Next' }).click();
    await expect(longPicker.getByRole('button', { name: 'Previous' })).toBeEnabled();
    await longPicker.getByLabel('Search files').fill('Picture 501');
    await expect(longPicker.getByRole('button', { name: 'Add Picture 501' })).toBeVisible();
    await expect(longPicker.getByRole('list', { name: 'Selected media' })).toContainText('Picture 501');
    await expect(page.getByLabel('HTML code')).toHaveValue(/files\//);
    await expect.poll(() => page.locator('iframe[title="Piece preview"]').evaluate(frame => frame.srcdoc)).toContain('9999999999999.test');
    await longPicker.getByRole('button', { name: 'Remove Picture 501 from list' }).click();
    await longPicker.getByRole('button', { name: 'Add Picture 501' }).click();
    await expect(longPicker.getByRole('list', { name: 'Selected media' })).toContainText('Picture 501');
    const audio = page.getByLabel('Recurring audio', { exact: true });
    await audio.focus();
    await expect(audio.locator('option')).toHaveCount(102);
    await expect(audio.locator('option:checked')).toHaveText('audio-101.wav');
    await page.getByRole('button', { name: 'Show more audio' }).click();
    await expect(audio.locator('option')).toHaveCount(103);
    console.log(width + 'px: paging, search, referenced file 501 and recurring audio passed');
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
