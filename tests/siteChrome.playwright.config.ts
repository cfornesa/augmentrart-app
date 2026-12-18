import { defineConfig } from '@playwright/test';
import { tmpdir } from 'node:os';
import path from 'node:path';

export default defineConfig({
  testDir: './e2e',
  testMatch: 'siteChrome.spec.ts',
  timeout: 180_000,
  workers: 1,
  outputDir: path.join(tmpdir(), 'augmentrart-s10-10-playwright-results'),
  use: {
    baseURL: `http://localhost:${process.env.E2E_PORT || '3000'}`,
    browserName: 'chromium',
    actionTimeout: 7_000,
  },
});
