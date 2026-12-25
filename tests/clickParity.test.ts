import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { CLICK_HELPER_SCRIPT } from '../src/core/clickHelper.js';
import { readSetting, writeSetting, isSettingOnlyChange, type ClickPlacement } from '../src/core/pieceRegistry.js';
import { applyAiEdit } from '../src/core/aiEdit.js';
import { createAiGenerator } from '../src/server/ai/generate.js';

const code = { htmlCode: '<main></main>', cssCode: '', generatedCode: 'window.augmentrartPoint(event, area)' };
function behaviour(html: string, placement: ClickPlacement) {
  const area = { getBoundingClientRect: () => ({ left: 10, top: 20, width: 400, height: 300 }) };
  const window: { augmentrartPoint?: (event: object, area: object) => { x: number; y: number } } = {};
  const document = { documentElement: area, getElementById: () => ({ getAttribute: () => readSetting(html) }) };
  vm.runInNewContext(CLICK_HELPER_SCRIPT, { window, document });
  const point = window.augmentrartPoint!({ clientX: 110, clientY: 170 }, area);
  assert.equal(point.x, 100);
  assert.equal(point.y, placement === 'exact' ? 150 : ({ top: 0, middle: 100, bottom: 200 }[placement]) + 50);
}
async function aiDoor(htmlCode: string) {
  const answer = await createAiGenerator({ stub: '1', apiKey: '', provider: 'mistral' })
    .edit({ ...code, htmlCode }, 'settings', '[stub:settings]');
  assert.ok(answer.ok);
  const result = applyAiEdit({ ...code, htmlCode }, 'settings', answer.value.edits);
  assert.ok(result.ok);
  assert.ok(isSettingOnlyChange(htmlCode, result.code.htmlCode));
  return result.code.htmlCode;
}

test('manual write is read by the AI settings check and drives the helper', () => {
  const html = writeSetting(code.htmlCode, 'middle');
  // The AI check accepts a setting-only change from the default.
  const base = writeSetting(code.htmlCode, 'exact');
  assert.ok(isSettingOnlyChange(base, html));
  assert.equal(readSetting(html), 'middle');
  behaviour(html, 'middle');
});

test('AI settings edit is read by the manual control and drives the helper', async () => {
  const html = await aiDoor(writeSetting(code.htmlCode, 'exact'));
  assert.equal(readSetting(html), 'top');
  behaviour(html, 'top');
});

test('crossed reads are rejected in both directions', async () => {
  const manual = writeSetting(code.htmlCode, 'bottom');
  const ai = await aiDoor(writeSetting(code.htmlCode, 'exact'));
  assert.throws(() => assert.equal(readSetting(manual), 'top'));
  assert.throws(() => assert.equal(readSetting(ai), 'bottom'));
});

test('manual and AI controls produce identical HTML for every AI-writable value', async () => {
  const { PIECE_SETTINGS } = await import('../src/core/pieceRegistry.js');
  const generator = createAiGenerator({ stub: '1', apiKey: '', provider: 'mistral' });
  const base = writeSetting('<main></main>', 'exact');
  for (const item of PIECE_SETTINGS) {
    if (item.key === 'piece-type' || item.key === 'drawing') continue;
    for (const value of item.values) {
      const manual = writeSetting(base, value, item.key);
      if (manual === base) continue;
      const answer = await generator.edit({ ...code, htmlCode: base }, 'settings', `[stub:control ${item.key} ${value}]`);
      assert.ok(answer.ok);
      const result = applyAiEdit({ ...code, htmlCode: base }, 'settings', answer.value.edits);
      assert.ok(result.ok);
      assert.equal(result.code.htmlCode, manual);
      assert.ok(isSettingOnlyChange(base, manual));
      const { sameSettingValues } = await import('../src/core/pieceRegistry.js');
      assert.equal(sameSettingValues(base, manual), false);
    }
  }
});
