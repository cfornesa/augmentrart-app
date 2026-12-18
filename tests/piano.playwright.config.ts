import os from 'node:os';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';
const state = (width: string) => path.join(os.tmpdir(), `augmentrart-app-e2e-auth-state-${width}.json`);
const port = process.env.E2E_PORT || '34119';
export default defineConfig({
  testDir: './e2e', workers: 1, timeout: 120_000,
  outputDir: '/private/tmp/augmentrart-s10-09-walk',
  use: { baseURL: `http://localhost:${port}` },
  projects: [
    { name: 'auth-setup-phone', testMatch: /auth\.setup\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 812 } } },
    { name: 'auth-setup-desktop', testMatch: /auth\.setup\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'phone', testMatch: /piano\.spec\.ts/, dependencies: ['auth-setup-phone'], use: { ...devices['Desktop Chrome'], storageState: state('phone'), viewport: { width: 375, height: 812 } } },
    { name: 'desktop', testMatch: /piano\.spec\.ts/, dependencies: ['auth-setup-desktop'], use: { ...devices['Desktop Chrome'], storageState: state('desktop'), viewport: { width: 1280, height: 800 } } },
  ],
  webServer: { command: 'npm run build && npm run db:setup && npm start', url: `http://localhost:${port}`,
    reuseExistingServer: false, env: { PORT: port, AI_STUB: '1', MISTRAL_API_KEY: '' }, timeout: 120_000 }
});
