import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { CLICK_HELPER_SCRIPT } from '../src/core/clickHelper.js';

test('maps click positions for each placement at three heights and both frame widths', () => {
  for (const width of [375, 1280]) for (const placement of ['exact', 'top', 'middle', 'bottom']) {
    const area = { getBoundingClientRect: () => ({ left: 10, top: 20, width, height: 300 }) };
    const window: any = {};
    const document: any = { documentElement: area, getElementById: () => ({ getAttribute: () => placement }) };
    vm.runInNewContext(CLICK_HELPER_SCRIPT, { window, document });
    for (const fraction of [.25, .5, .75]) {
      const point = window.augmentrartPoint({ clientX: 10 + width / 2, clientY: 20 + 300 * fraction }, area);
      const band = placement === 'top' ? 0 : placement === 'middle' ? 1 : placement === 'bottom' ? 2 : null;
      const expectedY = band === null ? 300 * fraction : band * 100 + fraction * 100;
      assert.equal(point.x, width / 2);
      assert.equal(point.y, expectedY);
      assert.equal(point.xPercent, 50);
      assert.ok(Math.abs(point.yPercent - expectedY / 3) < 1e-10);
    }
  }
});
