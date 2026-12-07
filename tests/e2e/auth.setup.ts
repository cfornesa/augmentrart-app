import { clerk, clerkSetup } from '@clerk/testing/playwright';
import { expect, test as setup } from '@playwright/test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

setup.describe.configure({ mode: 'serial' });

setup('sign in the configured test user and save browser state', async ({ page }, testInfo) => {
  const publishableKey = process.env.VITE_CLERK_PUBLISHABLE_KEY;
  const secretKey = process.env.CLERK_SECRET_KEY;
  const emailAddress = process.env.E2E_CLERK_USER_EMAIL;
  if (!publishableKey || !secretKey || !emailAddress) {
    throw new Error('Auth setup requires VITE_CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY, and E2E_CLERK_USER_EMAIL.');
  }

  await clerkSetup({ publishableKey, secretKey });
  await page.goto('/');
  await clerk.signIn({ page, emailAddress });
  await page.goto('/account');
  await expect(page.getByLabel('Name')).toBeVisible();
  const viewport = testInfo.project.name.endsWith('phone') ? 'phone' : 'desktop';
  const authStatePath = path.join(os.tmpdir(), `augmentrart-app-e2e-auth-state-${viewport}.json`);
  await fs.mkdir(path.dirname(authStatePath), { recursive: true });
  await page.context().storageState({ path: authStatePath });
});
