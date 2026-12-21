import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const [file, message, closingTag] of [
  ['src/web/components/PieceFrame.tsx', 'This piece could not run.', 'div'],
  ['src/web/features/wall/ArtistWall.tsx', 'We could not load this wall.', 'p'],
] as const) {
  test(file + ' error alert contains its message and no button', () => {
    const source = readFileSync(file, 'utf8');
    const alert = [...source.matchAll(new RegExp('<' + closingTag + '\\b[^>]*role="alert"[^>]*>[\\s\\S]*?</' + closingTag + '>', 'g'))]
      .map(match => match[0]).find(text => text.includes(message));
    assert.ok(alert);
    assert.doesNotMatch(alert, /<button\b/);
  });
}
