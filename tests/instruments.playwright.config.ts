import { defineConfig, devices } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';

const port = process.env.E2E_PORT || '34109';
const evidence = process.env.INSTRUMENT_EVIDENCE_DIR || '/private/tmp/augmentrart-s8-09-evidence';
const state = (width: string) => path.join(os.tmpdir(), `augmentrart-app-e2e-auth-state-${width}.json`);
export default defineConfig({
  testDir: './e2e', workers: 1, timeout: 120_000, outputDir: path.join(evidence, 'results'),
  use: { baseURL: `http://localhost:${port}`, launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] } },
  projects: [
    { name: 'auth-setup-phone', testMatch: /auth\.setup\.ts/, use: { ...devices['iPhone 13'], browserName: 'chromium', viewport: { width: 375, height: 812 } } },
    { name: 'auth-setup-desktop', testMatch: /auth\.setup\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'phone', testMatch: /instruments\.spec\.ts/, dependencies: ['auth-setup-phone'], use: { ...devices['iPhone 13'], browserName: 'chromium', viewport: { width: 375, height: 812 }, storageState: state('phone') } },
    { name: 'desktop', testMatch: /instruments\.spec\.ts/, dependencies: ['auth-setup-desktop'], use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, storageState: state('desktop') } }
  ],
  webServer: { command: 'npm run build && npm run db:setup && npm start', url: `http://localhost:${port}`,
    reuseExistingServer: true, env: { PORT: port, AI_STUB: '1' }, timeout: 120_000 }
});
