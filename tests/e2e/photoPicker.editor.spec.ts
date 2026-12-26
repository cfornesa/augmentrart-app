import { expect, test } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import { LIBRARY_PAGE_SIZE } from '../../src/core/uploadRules.js';

let server: ViteDevServer;
let origin: string;
test.beforeAll(async () => {
  server = await createServer({
    configFile: false, server: { host: '127.0.0.1', port: 0 }, plugins: [
      {
        name: 'photo-picker-test',
        enforce: 'pre',
        resolveId(id) {
          if (id === 'picker-test-entry') return '\0picker-test-entry';
          if (id === '@clerk/react') return '\0picker-test-auth';
        },
        load(id) {
          if (id === '\0picker-test-auth') return 'const getToken = async () => "test"; export const useAuth = () => ({ getToken });';
          if (id === '\0picker-test-entry') return `
            import React, { useState } from 'react';
            import { createRoot } from 'react-dom/client';
            import { PhotoPicker } from '/src/web/features/photo/PhotoPicker.tsx';
            import '/src/web/styles.css';
            function App() {
              const [open, setOpen] = useState(false);
              const [picked, setPicked] = useState('');
              return React.createElement(React.Fragment, null,
                React.createElement('button', { onClick: () => setOpen(true) }, 'Open picker'),
                React.createElement('output', null, picked),
                open && React.createElement(PhotoPicker, {
                  label: 'New photo piece', onClose: () => setOpen(false),
                  onPick: file => setPicked(file.id)
                }));
            }
            createRoot(document.getElementById('root')).render(React.createElement(App));
          `;
        },
      }, react(),
    ],
  });
  await server.listen();
  const address = server.httpServer!.address();
  if (!address || typeof address === 'string') throw new Error('No test server address');
  origin = 'http://127.0.0.1:' + address.port;
});
test.afterAll(async () => { await server?.close(); });

test('photo popup pages, picks and confirms an upload', async ({ page }) => {
  const files: { id: string; name: string; title: string | null; role: string; state: string; access: string }[] = Array.from({ length: LIBRARY_PAGE_SIZE + 1 }, (_, i) => ({
    id: String(i), name: 'Photo ' + i, title: null, role: 'image', state: 'ready', access: 'test',
  }));
  let failConfirm = true;
  await page.route('**/picker-test', route => route.fulfill({
    contentType: 'text/html',
    body: `<script type="module">
      import RefreshRuntime from '/@react-refresh';
      RefreshRuntime.injectIntoGlobalHook(window);
      window.$RefreshReg$ = () => {};
      window.$RefreshSig$ = () => type => type;
      window.__vite_plugin_react_preamble_installed__ = true;
    </script><div id="root"></div><script type="module" src="/@id/__x00__picker-test-entry"></script>`,
  }));
  await page.route('**/api/uploads?*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === 'POST') {
      expect(url.searchParams.get('role')).toBe('image');
      return route.fulfill({ status: 201, json: { file: { id: 'new', name: 'new.png' } } });
    }
    expect(url.searchParams.get('kind')).toBe('image');
    expect(url.searchParams.get('state')).toBe('ready');
    const offset = Number(url.searchParams.get('offset'));
    const pageFiles = files.slice(offset, offset + LIBRARY_PAGE_SIZE);
    return route.fulfill({ json: { files: [...pageFiles, { id: 'model', name: 'Model', role: 'model', state: 'ready', access: 'test' }], total: files.length } });
  });
  await page.route('**/api/uploads/new/details', async route => {
    expect(route.request().postDataJSON()).toEqual({ title: 'New photo', description: '', altText: 'A picture' });
    if (failConfirm) { failConfirm = false; return route.fulfill({ status: 500, json: { error: 'failed' } }); }
    files.unshift({ id: 'new', name: 'new.png', title: 'New photo', role: 'image', state: 'ready', access: 'test' });
    return route.fulfill({ json: {} });
  });
  await page.route('**/files/*?*', route => route.fulfill({
    contentType: 'image/png',
    body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aX8AAAAASUVORK5CYII=', 'base64'),
  }));
  await page.goto(origin + '/picker-test');
  const opener = page.getByRole('button', { name: 'Open picker' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'New photo piece' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.photo-picker__tile img')).toHaveCount(LIBRARY_PAGE_SIZE);
  await expect(dialog.getByRole('button', { name: 'Model' })).toHaveCount(0);
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy();
  await dialog.getByRole('button', { name: 'More photos' }).click();
  await expect(dialog.getByRole('button', { name: 'Photo ' + LIBRARY_PAGE_SIZE, exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Previous photos' }).click();
  await dialog.getByLabel('Upload a picture').setInputFiles({
    name: 'new.png', mimeType: 'image/png', buffer: Buffer.from([137, 80, 78, 71]),
  });
  await dialog.getByLabel('Title', { exact: true }).fill('New photo');
  await dialog.getByLabel('Alt text').fill('A picture');
  await dialog.getByRole('button', { name: 'Confirm photo' }).click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(dialog.getByLabel('Title', { exact: true })).toHaveValue('New photo');
  await dialog.getByRole('button', { name: 'Confirm photo' }).click();
  const tile = dialog.getByRole('button', { name: 'New photo', exact: true });
  await expect(tile).toBeVisible();
  await expect(dialog).toBeVisible();
  await tile.click();
  await expect(page.locator('output')).toHaveText('new');
  await expect(opener).toBeFocused();
});

test('photo popup cancels and returns focus', async ({ page }) => {
  await page.route('**/picker-test', route => route.fulfill({
    contentType: 'text/html',
    body: `<script type="module">
      import RefreshRuntime from '/@react-refresh';
      RefreshRuntime.injectIntoGlobalHook(window);
      window.$RefreshReg$ = () => {};
      window.$RefreshSig$ = () => type => type;
      window.__vite_plugin_react_preamble_installed__ = true;
    </script><div id="root"></div><script type="module" src="/@id/__x00__picker-test-entry"></script>`,
  }));
  await page.route('**/api/uploads?*', route => route.fulfill({ json: { files: [], total: 0 } }));
  await page.goto(origin + '/picker-test');
  const opener = page.getByRole('button', { name: 'Open picker' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'New photo piece' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('navigation', { name: 'Photo pages' })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});
