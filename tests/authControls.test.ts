import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { createServer } from 'vite';

test('the site menu links to the media library only when signed in', async () => {
  let signedIn = false;
  const server = await createServer({
    configFile: false,
    appType: 'custom',
    ssr: { noExternal: ['@clerk/react'] },
    server: { middlewareMode: true },
    plugins: [{
      name: 'test-clerk-menu',
      enforce: 'pre',
      resolveId(id) { if (id === '@clerk/react') return '\0test-clerk-menu'; },
      load(id) {
        if (id === '\0test-clerk-menu') return `
          export function useAuth() { return { isLoaded: true, isSignedIn: globalThis.__menuSignedIn }; }
          export function useClerk() { return { signOut() {} }; }
          export function Show({ when, children }) {
            return (when === 'signed-in') === globalThis.__menuSignedIn ? children : null;
          }`;
      },
    }],
  });
  const state = globalThis as typeof globalThis & { __menuSignedIn?: boolean };
  try {
    const { default: AuthControls } = await server.ssrLoadModule('/src/web/features/identity/AuthControls.tsx');
    const render = () => {
      state.__menuSignedIn = signedIn;
      return renderToStaticMarkup(createElement(MemoryRouter, null,
        createElement(AuthControls, { checkAdmin: async () => {} })));
    };
    const signedOut = render();
    assert.match(signedOut, /href="\/sign-in"/);
    assert.doesNotMatch(signedOut, /href="\/workspace\/uploads"/);
    signedIn = true;
    const signedInMenu = render();
    assert.match(signedInMenu, /<a[^>]*href="\/workspace\/uploads"[^>]*>Media library<\/a>/);
    assert.match(signedInMenu, /href="\/workspace"/);
    assert.match(signedInMenu, /href="\/account"/);
    assert.doesNotMatch(signedInMenu, /href="\/sign-in"/);
  } finally {
    delete state.__menuSignedIn;
    await server.close();
  }
});
