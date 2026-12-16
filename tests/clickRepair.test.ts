import test from 'node:test';
import assert from 'node:assert/strict';
import { hasClickHelper, isSettingOnlyChange, writeSetting, readSetting } from '../src/core/pieceRegistry.js';
import { editSystemInstructions, CLICK_REPAIR_PROMPT } from '../src/core/aiInstructions.js';
import { blueHourGarden } from './fixtures/blueHourGarden.js';

test('repair instructions require matching placement units', () => {
  assert.match(CLICK_REPAIR_PROMPT, /Never convert between the forms/);
  assert.ok(editSystemInstructions('js').includes(CLICK_REPAIR_PROMPT));
});

test('registry changes preserve all other code', () => {
  const before = writeSetting(blueHourGarden.htmlCode, 'exact');
  const after = writeSetting(before, 'top');
  assert.equal(readSetting(after), 'top');
  assert.ok(isSettingOnlyChange(before, after));
  assert.equal(isSettingOnlyChange(before, after + '<p>extra</p>'), false);
  assert.equal(isSettingOnlyChange(before, after.replace('top"', 'invalid"')), false);
});

test('helper detection rejects the original click code', () => {
  assert.equal(hasClickHelper(blueHourGarden.generatedCode), false);
  assert.equal(hasClickHelper('window.augmentrartPoint(event, area)'), true);
});
