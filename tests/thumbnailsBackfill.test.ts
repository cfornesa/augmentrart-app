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

import * as thumbnails from '../src/web/features/thumbnails/thumbnailApi.js';

for (const status of [401, 403]) {
  test(`candidate retries ${status} with an uncached token`, async () => {
    const calls: unknown[] = [], tokens: string[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = async (_url, options) => {
      tokens.push(new Headers(options?.headers).get('Authorization')!);
      return new Response(JSON.stringify(tokens.length === 1 ? { error: 'forbidden' } : { candidate: null }),
        { status: tokens.length === 1 ? status : 200 });
    };
    try {
      const result = await thumbnails.thumbnailApi.backfill(async options => {
        calls.push(options); return options?.skipCache ? 'fresh' : 'old';
      });
      assert.deepEqual(tokens, ['Bearer old', 'Bearer fresh']);
      assert.deepEqual(calls, [undefined, { skipCache: true }]);
      assert.deepEqual(result, { saved: 0, skipped: 0, failures: [] });
    } finally { globalThis.fetch = original; }
  });

  test(`store retries ${status} with an uncached token`, async () => {
    const api = thumbnails as unknown as {
      withThumbnailToken: (source: (options?: { skipCache: boolean }) => Promise<string | null>,
        request: (token: string) => Promise<unknown>) => Promise<unknown>;
      storeThumbnail: (token: string, id: number, blob: Blob, backfill: boolean) => Promise<unknown>;
    };
    const original = globalThis.fetch, tokens: string[] = [], calls: unknown[] = [];
    globalThis.fetch = async (_url, options) => {
      tokens.push(new Headers(options?.headers).get('Authorization')!);
      return new Response(JSON.stringify(tokens.length === 1 ? { error: 'forbidden' } : { id: 'saved' }),
        { status: tokens.length === 1 ? status : 201 });
    };
    try {
      await api.withThumbnailToken(async options => {
        calls.push(options); return options?.skipCache ? 'fresh' : 'old';
      }, token => api.storeThumbnail(token, 1, new Blob(['png']), true));
      assert.deepEqual(tokens, ['Bearer old', 'Bearer fresh']);
      assert.deepEqual(calls, [undefined, { skipCache: true }]);
    } finally { globalThis.fetch = original; }
  });
}

test('candidate failure preserves partial results and marks the run stopped early', async () => {
  const result = await runThumbnailBackfill(async after => {
    if (after === 2) throw new Error('candidate unavailable');
    return { versionId: after + 1, title: 'Piece ' + (after + 1), htmlCode: '', cssCode: '', generatedCode: '' };
  }, async candidate => candidate.versionId === 2 ? { blob: null, cause: 'No image' } : { blob: new Blob(['png']) },
  async () => {});
  assert.deepEqual(result, { saved: 1, skipped: 1, failures: [{ title: 'Piece 2', cause: 'No image' }], stoppedEarly: true });
});

test('store refusal is recorded and a full run continues without a stopped marker', async () => {
  const result = await runThumbnailBackfill(async after => after < 2
    ? { versionId: after + 1, title: 'Piece ' + (after + 1), htmlCode: '', cssCode: '', generatedCode: '' } : null,
  async () => ({ blob: new Blob(['png']) }), async id => { if (id === 1) throw new Error('refused'); });
  assert.deepEqual(result, { saved: 1, skipped: 1, failures: [{ title: 'Piece 1', cause: 'Could not save thumbnail' }] });
});
