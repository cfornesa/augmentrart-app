import { chromium } from '@playwright/test';
import { clerk, clerkSetup } from '@clerk/testing/playwright';
import assert from 'node:assert/strict';

await clerkSetup({ publishableKey: process.env.VITE_CLERK_PUBLISHABLE_KEY!, secretKey: process.env.CLERK_SECRET_KEY! });
const browser = await chromium.launch({ headless: false, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
try {
  for (const width of [1280, 375]) {
    const page = await browser.newPage({ viewport: { width, height: width === 1280 ? 800 : 812 } });
    await page.addInitScript(() => {
      const interval = window.setInterval.bind(window);
      window.setInterval = ((handler: TimerHandler, delay?: number, ...args: unknown[]) => interval(() => {
        if (delay === 250 && document.documentElement.dataset.hideReadout === 'yes') return;
        if (typeof handler === 'function') handler(...args);
      }, delay)) as typeof window.setInterval;
    });
    await page.goto('http://localhost:3000/');
    await clerk.signIn({ page, emailAddress: process.env.E2E_CLERK_USER_EMAIL! });
    await page.goto('http://localhost:3000/room');
    await page.getByRole('button', { name: 'Start camera' }).click();
    await page.getByRole('button', { name: 'Start hand navigation' }).click();
    const panel = page.getByLabel('Hand readout');
    await panel.waitFor();
    await page.waitForTimeout(1600);
    const first = await panel.innerText();
    await page.waitForTimeout(500);
    const second = await panel.innerText();
    for (const label of ['Delegate:', 'Frame rate:', 'Absent samples:', 'Wrist offset:', 'Implied turn:']) assert.ok(second.includes(label));
    console.log(width, JSON.stringify({ first, second }));
    const rates: { on: number[]; off: number[] } = { on: [], off: [] };
    for (let i = 0; i < 3; i++) for (const mode of ['on', 'off'] as const) {
      await page.evaluate(mode => {
        document.documentElement.dataset.hideReadout = mode === 'off' ? 'yes' : 'no';
        const panel = document.querySelector<HTMLElement>('.room-hand-readout');
        if (panel) panel.style.visibility = mode === 'off' ? 'hidden' : 'visible';
      }, mode);
      const fps = await page.evaluate<number>(`new Promise(resolve => {
        let first = 0, count = 0;
        const frame = now => {
          if (!first) first = now;
          count++;
          if (now - first >= 4000) resolve((count - 1) * 1000 / (now - first));
          else requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      })`);
      rates[mode].push(Number(fps.toFixed(1)));
    }
    console.log(width, 'frame pace', JSON.stringify(rates));
    await page.getByRole('button', { name: 'Stop hand navigation' }).click();
    await panel.waitFor({ state: 'hidden' });
    await page.close();
  }
} finally { await browser.close(); }
