// Run against a real local app with drawing-anyone and drawing-off photo fixtures.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const browser = await chromium.launch();
try {
  for (const width of [375, 1280]) {
    for (const input of ['mouse', 'touch'] as const) {
      const context = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: input === 'touch' });
      const page = await context.newPage();
      const base = process.env.DRAWING_TEST_URL ?? 'http://localhost:38127';
      const cdp = input === 'touch' ? await context.newCDPSession(page) : null;
      async function drag(x: number, y: number) {
        if (cdp) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 10, y }] });
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        } else {
          await page.mouse.move(x, y); await page.mouse.down();
          await page.mouse.move(x + 10, y); await page.mouse.up();
        }
      }
      await page.goto(base + (input === 'mouse' ? '/piece/' : '/view/') + 'drawing-anyone');
      const canvas = page.locator('.photo-drawing-canvas');
      await canvas.waitFor();
      assert.equal(await canvas.evaluate(el => getComputedStyle(el).pointerEvents), 'none');
      const pencil = page.getByRole('button', { name: 'Pencil' });
      await pencil.focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Paint');
      await page.getByRole('button', { name: 'Colour', exact: true }).click();
      await page.getByRole('textbox', { name: 'Hex colour' }).fill('#12ab67');
      await page.getByRole('textbox', { name: 'Hex colour' }).press('Tab');
      await page.getByRole('button', { name: 'Close colour picker' }).click();
      await pencil.click();
      await canvas.scrollIntoViewIfNeeded();
      const box = await canvas.boundingBox(); assert.ok(box);
      const x = box.x + box.width * .4, y = box.y + box.height * .5;
      const alpha = () => canvas.evaluate(el => {
        const c = el as HTMLCanvasElement;
        return c.getContext('2d')!.getImageData(Math.round(c.width * .4), Math.round(c.height * .5), 1, 1).data[3];
      });
      await drag(x, y);
      assert.ok((await alpha())! > 0);
      await page.setViewportSize({ width: width === 375 ? 1280 : 375, height: 800 });
      await page.waitForTimeout(100);
      assert.ok((await alpha())! > 0);
      await page.setViewportSize({ width, height: 800 });
      await page.waitForTimeout(100);
      await page.getByRole('button', { name: 'Eraser' }).click();
      await canvas.scrollIntoViewIfNeeded();
      const erasedBox = await canvas.boundingBox(); assert.ok(erasedBox);
      await drag(erasedBox.x + erasedBox.width * .4, erasedBox.y + erasedBox.height * .5);
      assert.equal(await alpha(), 0);
      await pencil.click(); await canvas.scrollIntoViewIfNeeded();
      const nextBox = await canvas.boundingBox(); assert.ok(nextBox);
      await drag(nextBox.x + nextBox.width * .4, nextBox.y + nextBox.height * .5);
      assert.ok((await alpha())! > 0);
      await page.reload(); await canvas.waitFor();
      assert.equal(await alpha(), 0);
      await page.goto(base + '/piece/drawing-off');
      await page.getByRole('heading', { name: 'drawing-off' }).waitFor();
      assert.equal(await page.getByRole('group', { name: 'Drawing tool' }).count(), 0);
      await context.close();
      console.log(`${width} ${input}: draw, resize, erase, keyboard, reload, off passed`);
    }
  }
} finally { await browser.close(); }
