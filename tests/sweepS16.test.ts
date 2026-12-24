import { AI_SENTENCES } from '../src/web/aiSentences.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { writeSetting } from '../src/core/pieceRegistry.js';
import { resolvePieceTitle } from '../src/core/pieceRules.js';

test('writing a setting preserves a second settings element and its keys', () => {
  const second = '<div id="augmentrart-settings" data-mic="on" data-scale="minor"></div>';
  const result = writeSetting('<div id="augmentrart-settings" data-click-placement="top"></div>' + second, 'bottom');
  assert.ok(result.includes(second));
});

test('numbered titles stay within the title limit', () => {
  const title = 'a'.repeat(80);
  const result = resolvePieceTitle(title, [title], false);
  assert.ok('title' in result);
  assert.ok(result.title.length <= 80);
  assert.ok(result.title.endsWith(' 2'));
});

test('run limit messages describe the rolling window', () => {
  for (const code of ['daily_limit', 'app_limit']) {
    assert.match(AI_SENTENCES[code]!, /last 24 hours/);
    assert.doesNotMatch(AI_SENTENCES[code]!, /tomorrow/);
  }
});
