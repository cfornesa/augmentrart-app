// Install the Chromium browser once with: npx playwright install chromium
import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL || 'http://localhost:3000';
const useLocalServer = !process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL,
    ...devices['Desktop Chrome'],
  },
  projects: [
    {
      name: 'phone',
      use: { ...devices['iPhone 13'], browserName: 'chromium', viewport: { width: 375, height: 812 } },
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  ...(useLocalServer
    ? {
        webServer: {
          command: 'npm run build && npm run db:setup && npm start',
          url: baseURL,
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
        },
      }
    : {}),
});
