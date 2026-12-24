import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const auth = { name: 'test-auth', enforce: 'pre', resolveId(id) { if (id === '@clerk/react') return '\0test-auth'; },
  load(id) { if (id === '\0test-auth') return 'const getToken = async () => "test"; export function useAuth() { return { getToken, isLoaded: true, isSignedIn: true }; }'; } };
const server = await createServer({ configFile: false, plugins: [auth, react()], server: { host: '127.0.0.1', port: 0 } });
await server.listen();
const browser = await chromium.launch();
const base = 'http://127.0.0.1:' + server.httpServer.address().port;
const shots = '/private/tmp/augmentrart-s14-04-shots';
await mkdir(shots, { recursive: true });
try {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.route('**/create-proof', route => route.fulfill({ contentType: 'text/html', body: '<link rel="stylesheet" href="/src/web/styles.css"><div id="root"></div><script type="module">import Refresh from "/@react-refresh"; Refresh.injectIntoGlobalHook(window); window.$RefreshReg$=()=>{}; window.$RefreshSig$=()=>type=>type; window.__vite_plugin_react_preamble_installed__=true; import("/tests/mediaAi.browser.tsx");</script>' }));
    await page.route('**/api/ai/status', route => route.fulfill({ json: { configured: true, remainingToday: 10 } }));
    await page.route('**/api/uploads?*', route => {
      const params = new URL(route.request().url()).searchParams;
      const files = [
        { id: 'a'.repeat(32), role: 'image', name: 'cloud.png', title: 'Cloud', altText: 'Cloud', state: 'ready', access: 'test' },
        { id: 'b'.repeat(32), role: 'model', name: 'moon.glb', title: 'Moon', altText: 'Moon', state: 'ready', access: 'test' },
        ...Array.from({ length: 499 }, (_, i) => ({ id: (i + 3).toString(16).padStart(32, '0'), role: 'image',
          name: `picture-${i + 3}.png`, title: `Picture ${i + 3}`, altText: 'Picture', state: 'ready', access: 'test' }))
      ].filter(file => params.get('state') !== 'draft' && (!params.get('kind') || params.get('kind').split(',').includes(file.role)) &&
        (!params.get('q') || file.title.toLowerCase().includes(params.get('q').toLowerCase())));
      const offset = Number(params.get('offset') ?? 0);
      return route.fulfill({ json: { files: files.slice(offset, offset + 24), total: files.length } });
    });
    await page.route('**/files/**', route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56"><rect width="56" height="56" fill="#47759b"/></svg>' }));
    await page.goto(base + '/create-proof');
    await page.getByRole('button', { name: 'Add media' }).click();
    await expect(page.getByText('501 matching files')).toBeVisible();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByLabel('Search files').fill('Picture 501');
    await expect(page.getByRole('button', { name: 'Add Picture 501' })).toBeVisible();
    await page.getByLabel('Search files').fill('');
    await page.getByRole('button', { name: 'Add Moon' }).click();
    await page.getByRole('button', { name: 'Add Cloud' }).click();
    await page.getByLabel('What is it for?').first().fill('Planet');
    await page.getByLabel('What is it for?').last().fill('Sky');
    await page.getByRole('button', { name: 'Move up Cloud' }).click();
    await page.getByLabel('Describe the piece you want to see').fill('A moon in a cloudy sky');
    await expect(page.getByRole('list', { name: 'Selected media' }).getByRole('listitem').first()).toContainText('Cloud');
    await expect(page.getByRole('button', { name: 'Make it' })).toBeEnabled();
    await page.screenshot({ path: shots + '/create-' + width + '.png', fullPage: true });
    console.log(width + 'px: picker, intent, ordering and create prompt passed');
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
