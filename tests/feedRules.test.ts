import assert from 'node:assert/strict';
import test from 'node:test';
import { compareFeedItems, feedOptions, FEED_PAGE_SIZE, type FeedItem } from '../src/core/feedRules.js';

const item = (kind: FeedItem['kind'], slug: string, updatedAt: string, loveCount = 0): FeedItem => {
  const common = { slug, title: slug, artist: { name: 'Artist', slug: 'artist' }, updatedAt, loveCount };
  return kind === 'piece' ? { ...common, kind } : { ...common, kind, excerpt: 'First words' };
};
const a = item('piece', 'a', '2026-01-01T00:00:00.000000Z', 2);
const b = item('piece', 'b', a.updatedAt, 2);
const c = item('post', 'a', a.updatedAt, 2);
const d = item('post', 'd', '2026-02-01T00:00:00.000000Z', 1);
const e = item('piece', 'e', '2025-12-01T00:00:00.000000Z', 3);

test('feed choices default safely and page size is 24', () => {
  assert.equal(FEED_PAGE_SIZE, 24);
  assert.deepEqual(feedOptions({}), { show: 'everything', sort: 'newest', offset: 0 });
  assert.deepEqual(feedOptions({ show: 'pieces', sort: 'oldest', offset: '24' }), { show: 'pieces', sort: 'oldest', offset: 24 });
  assert.deepEqual(feedOptions({ show: 'posts', sort: 'loved' }), { show: 'posts', sort: 'loved', offset: 0 });
  for (const value of ['unknown', '', ['pieces'], null, -1]) {
    assert.deepEqual(feedOptions({ show: value, sort: value, offset: value }), { show: 'everything', sort: 'newest', offset: 0 });
  }
  for (const offset of ['-1', '1.5', '1e3', '9007199254740992']) assert.equal(feedOptions({ offset }).offset, 0);
});

test('feed sorts by time, kind and slug, with love count first for most loved', () => {
  const order = (sort: 'newest' | 'oldest' | 'loved') =>
    [c, b, e, a, d].sort((x, y) => compareFeedItems(x, y, sort)).map(x => x.kind + ':' + x.slug);
  assert.deepEqual(order('newest'), ['post:d', 'piece:a', 'piece:b', 'post:a', 'piece:e']);
  assert.deepEqual(order('oldest'), ['piece:e', 'piece:a', 'piece:b', 'post:a', 'post:d']);
  assert.deepEqual(order('loved'), ['piece:e', 'piece:a', 'piece:b', 'post:a', 'post:d']);
});
