import assert from 'node:assert/strict';
import test from 'node:test';
import { AI_LIMITS, AI_TARGETS, checkCreateAnswer, checkEditAnswer, codeIsWithinEditLimit, isAiTarget, validatePrompt } from '../src/core/aiRules.js';

test('AI targets and prompt limits are exact', () => {
  assert.deepEqual(AI_TARGETS, ['background', 'visual-object', 'audio', 'overlay', 'settings', 'html', 'css', 'js']);
  assert.equal(validatePrompt('a'), undefined);
  assert.equal(validatePrompt('x'.repeat(1000)), undefined);
  assert.equal(validatePrompt(''), 'prompt');
  assert.equal(validatePrompt('  '), 'prompt');
  assert.equal(validatePrompt('x'.repeat(1001)), 'prompt');
  assert.equal(validatePrompt(null), 'prompt');
  assert.ok(isAiTarget('visual-object'));
  assert.ok(!isAiTarget('whole-piece'));
  assert.deepEqual(AI_LIMITS, { promptCharacters: { min: 1, max: 1000 }, inFlightPerArtist: 1, inFlightApp: 3, dailyPerArtist: 50, dailyApp: 200, editCodeCharacters: 40000, staleRunMs: 300000, outputTokens: 16000, timeoutMs: 180000 });
});

test('create answer checks shape, title and nonempty code', () => {
  assert.deepEqual(checkCreateAnswer({ title: 'New', htmlCode: '<p>x</p>', cssCode: '', generatedCode: '' }), { title: 'New', htmlCode: '<p>x</p>', cssCode: '', generatedCode: '' });
  assert.equal(checkCreateAnswer({ title: 'New', htmlCode: '', cssCode: ' ', generatedCode: '' }), 'ai_empty');
  assert.equal(checkCreateAnswer({ title: 'New', htmlCode: '', cssCode: '', generatedCode: '' }), 'ai_empty');
  assert.equal(checkCreateAnswer({ title: 2, htmlCode: '', cssCode: '', generatedCode: 'x' }), 'ai_bad_output');
});

test('edit answer checks shape, fields, and code size limit', () => {
  assert.deepEqual(checkEditAnswer({ edits: [{ field: 'cssCode', find: 'a', replace: 'b' }] }, 'css'), { edits: [{ field: 'cssCode', find: 'a', replace: 'b' }] });
  assert.equal(checkEditAnswer({ edits: [] }, 'css'), 'ai_bad_output');
  assert.equal(checkEditAnswer({ edits: [{ field: 'title', find: 'a', replace: 'b' }] }, 'settings'), 'ai_bad_output');
  assert.equal(checkEditAnswer({ edits: [{ field: 'htmlCode', find: 1, replace: 'b' }] }, 'html'), 'ai_bad_output');
  assert.equal(checkEditAnswer({ edits: [{ field: 'cssCode', find: 'a', replace: 'b' }] }, 'html'), 'ai_bad_output');
  assert.ok(codeIsWithinEditLimit({ htmlCode: 'a'.repeat(40000), cssCode: '', generatedCode: '' }));
  assert.ok(!codeIsWithinEditLimit({ htmlCode: 'a'.repeat(40000), cssCode: 'b', generatedCode: '' }));
});
