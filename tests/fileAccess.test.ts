import assert from 'node:assert/strict';
import test from 'node:test';
import { addFileAccess } from '../src/core/fileAccess.js';
import { checkFileToken, issueFileToken } from '../src/server/fileToken.js';

test('adds only each referenced file token to code text', () => {
  const id = 'a'.repeat(32);
  assert.equal(addFileAccess(`<img src="/files/${id}"> /files/${'b'.repeat(32)}`, { [id]: 'x.y' }), `<img src="/files/${id}?access=x.y"> /files/${'b'.repeat(32)}`);
});

test('file token is one-file, expires after one hour, and depends on derived secret', () => {
  const id = 'c'.repeat(32); const now = 1_000_000; const token = issueFileToken(id, 'secret', now);
  assert.equal(checkFileToken(id, token, 'secret', now), true);
  assert.equal(checkFileToken('d'.repeat(32), token, 'secret', now), false);
  assert.equal(checkFileToken(id, token, 'rotated', now), false);
  assert.equal(checkFileToken(id, token, 'secret', now + 3_600_000), false);
  assert.equal(token.includes('secret'), false);
});
