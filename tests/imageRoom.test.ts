import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('image view has no animation loop or camera acquisition', () => {
  const source = readFileSync('src/web/features/rooms/ImmersiveImage.tsx', 'utf8');
  assert.doesNotMatch(source, /requestAnimationFrame|setInterval|setTimeout|getUserMedia|sharedCamera|<video\b/);
});
