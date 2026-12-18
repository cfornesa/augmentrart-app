import assert from 'node:assert/strict';
import test from 'node:test';
import { runThumbnailBackfill } from '../src/web/features/thumbnails/thumbnailApi.js';

test('backfill reports each failed piece and continues through the live set', async () => {
  const candidates = ['Good', 'Empty', 'Broken', 'Upload failed', 'Last'].map((title, index) => ({
    title, versionId: index + 1, htmlCode: '', cssCode: '', generatedCode: '',
  }));
  const stored: number[] = [];
  const result = await runThumbnailBackfill(
    async after => candidates.find(candidate => candidate.versionId > after) ?? null,
    async candidate => {
      if (candidate.title === 'Empty') return { blob: null, cause: 'Piece encountered an error' };
      if (candidate.title === 'Broken') throw new Error('capture');
      return { blob: new Blob(['png']) };
    },
    async id => { if (id === 4) throw new Error('upload'); stored.push(id); },
  );
  assert.deepEqual(stored, [1, 5]);
  assert.deepEqual(result, { saved: 2, skipped: 3, failures: [
    { title: 'Empty', cause: 'Piece encountered an error' },
    { title: 'Broken', cause: 'Capture failed' },
    { title: 'Upload failed', cause: 'Could not save thumbnail' },
  ] });
});
