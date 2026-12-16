import test from 'node:test';
import assert from 'node:assert/strict';
import { validPostText } from '../src/core/postRules.js';
test('post text preserves lines and enforces limits', () => {
  assert.equal(validPostText({title:'a'.repeat(80),body:'b'.repeat(5000)}),true);
  assert.equal(validPostText({title:'a',body:'one\ntwo <script>'}),true);
  for (const [title,body] of [['','b'],['a'.repeat(81),'b'],['a',' '],['a','b'.repeat(5001)]])
    assert.equal(validPostText({title,body}),false);
  assert.equal(validPostText(null),false);
});
