import { defineConfig } from '@playwright/test';

export default defineConfig({
  outputDir: '/private/tmp/augmentrart-s13-04-playwright-results',
  testDir: '.',
  testMatch: 'immersive.spec.ts',
  use: { baseURL: 'http://127.0.0.1:4178', browserName: 'chromium' },
  webServer: {
    command: 'npm run dev:web -- --host 127.0.0.1 --port 4178 --strictPort',
    url: 'http://127.0.0.1:4178',
    reuseExistingServer: false,
  },
  projects: [
    { name: 'phone', use: { viewport: { width: 375, height: 812 }, hasTouch: true } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
  ],
});
