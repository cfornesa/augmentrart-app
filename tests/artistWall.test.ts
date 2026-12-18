import test from 'node:test';
import assert from 'node:assert/strict';
import { loadArtistWall } from '../src/web/features/wall/wallData.js';
import type { GalleryPiece } from '../src/web/api.js';
import { exhibitSlots } from '../src/core/exhibitSlots.js';

test('wall reads only the published artist pages in order and feeds their slots to the shared rule', async () => {
  const artist = { slug: 'ada', name: 'Ada', bio: '' };
  const piece = (slug: string): GalleryPiece => ({ slug, title: slug, artist, description: '', updatedAt: '', thumbnailUrl: null });
  const publicPieces = ['first', 'second', 'third'].map(piece);
  const calls: Array<[string, number]> = [];
  const wall = await loadArtistWall('ada', async (slug, offset = 0) => {
    calls.push([slug, offset]);
    return { artist, pieces: publicPieces.slice(offset, offset + 2), hasMore: offset === 0 };
  });
  assert.deepEqual(calls, [['ada', 0], ['ada', 2]]);
  const slots = wall!.pieces.map((p, x) => ({ id: p.slug, x, z: 0 }));
  assert.deepEqual(slots.map(s => s.id), ['first', 'second', 'third']);
  assert.ok(!slots.some(s => ['draft', 'archived'].includes(s.id)));
  assert.deepEqual(exhibitSlots(slots, { x: 2, z: 0 }, 375).live, ['third']);
  assert.equal(exhibitSlots(slots, { x: 1, z: 0 }, 1280).live.length, 3);
});

test('unknown artists do not produce a wall', async () => {
  assert.equal(await loadArtistWall('missing', async () => null), null);
});
