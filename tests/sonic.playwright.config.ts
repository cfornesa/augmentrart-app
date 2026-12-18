import { defineConfig, devices } from '@playwright/test';
const port = process.env.E2E_PORT || '34119';
export default defineConfig({
  testDir: './e2e', testMatch: /sonic\.spec\.ts/, workers: 1,
  use: { baseURL: 'http://localhost:' + port },
  projects: [
    { name: 'phone', use: { ...devices['iPhone 13'], browserName: 'chromium', viewport: { width: 375, height: 812 } } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: { command: 'npm start', url: 'http://localhost:' + port, reuseExistingServer: false,
    env: { PORT: port, AI_STUB: '1' }, timeout: 120000 },
});
