// Install the Chromium browser once with: npx playwright install chromium
import { defineConfig, devices } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

if (!process.env.TEST_WORKER_INDEX) {
  process.on('exit', () => {
    for (const viewport of ['phone', 'desktop']) {
      fs.rmSync(path.join(os.tmpdir(), `augmentrart-app-e2e-auth-state-${viewport}.json`), { force: true });
    }
  });
}

// E2E_PORT moves the local server when another program already holds 3000.
const port = process.env.E2E_PORT || '3000';
const baseURL = process.env.E2E_BASE_URL || `http://localhost:${port}`;
const useLocalServer = !process.env.E2E_BASE_URL;
process.env.FILE_STORE_DIR ||= path.join(os.tmpdir(), 'augmentrart-app-e2e-files');
const hasAuthConfig = Boolean(
  process.env.VITE_CLERK_PUBLISHABLE_KEY &&
  process.env.CLERK_SECRET_KEY &&
  process.env.E2E_CLERK_USER_EMAIL,
);
const authSetupEnabled = useLocalServer && hasAuthConfig;

export default defineConfig({
  testDir: './tests/e2e',
  // The signed-in specs edit the same test user's artist profile in both viewport projects.
  workers: 1,
  use: {
    baseURL,
    ...devices['Desktop Chrome'],
  },
  projects: [
    ...(authSetupEnabled
      ? [
          {
            name: 'auth-setup-phone',
            testMatch: /auth\.setup\.ts/,
            use: { ...devices['iPhone 13'], browserName: 'chromium', viewport: { width: 375, height: 812 } },
          },
          {
            name: 'auth-setup-desktop',
            testMatch: /auth\.setup\.ts/,
            use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
          },
        ]
      : []),
    {
      name: 'phone',
      use: { ...devices['iPhone 13'], browserName: 'chromium', viewport: { width: 375, height: 812 } },
      testMatch: /(?:public|auth|workspace|editor|publishing|admin|directory|templates|accent|uploads|ai|embed|clickControl|clicks|posts|reactions|feed|s13Walk|s13Capture|skySettings|themeTokens)\.spec\.ts/,
      ...(authSetupEnabled ? { dependencies: ['auth-setup-phone'] } : {}),
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
      testMatch: /(?:public|auth|workspace|editor|publishing|admin|directory|templates|accent|uploads|ai|embed|clickControl|clicks|posts|reactions|feed|s13Walk|s13Capture|skySettings|themeTokens)\.spec\.ts/,
      ...(authSetupEnabled ? { dependencies: ['auth-setup-desktop'] } : {}),
    },
  ],
  ...(useLocalServer
    ? {
        webServer: {
          command: 'npm run build && npm run db:setup && npm start',
          env: {
            FILE_STORE_DIR: process.env.FILE_STORE_DIR,
            PORT: port,
            // The AI stub and no real key: the browser tests never reach a provider.
            AI_STUB: '1',
            MISTRAL_API_KEY: '',
          },
          url: baseURL,
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
        },
      }
    : {}),
});
