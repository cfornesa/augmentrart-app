export const FEED_PAGE_SIZE = 24;
export const FEED_SHOW = ['everything', 'pieces', 'posts'] as const;
export const FEED_SORT = ['newest', 'oldest', 'loved'] as const;
export type FeedShow = typeof FEED_SHOW[number];
export type FeedSort = typeof FEED_SORT[number];
type FeedCommon = {
  slug: string;
  title: string;
  artist: { name: string; slug: string };
  /** UTC ISO timestamp with six fractional digits, as returned by the store. */
  updatedAt: string;
  loveCount: number;
};
export type FeedItem = FeedCommon & ({ kind: 'piece' } | { kind: 'post'; excerpt: string });
export type FeedOptions = { show: FeedShow; sort: FeedSort; offset: number };
export type FeedPage = { items: FeedItem[]; hasMore: boolean };

export function feedOptions(input: { show?: unknown; sort?: unknown; offset?: unknown }): FeedOptions {
  const show = FEED_SHOW.find(value => value === input.show) ?? 'everything';
  const sort = FEED_SORT.find(value => value === input.sort) ?? 'newest';
  const raw = input.offset;
  const n = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : 0;
  const offset = Number.isSafeInteger(n) && n >= 0 ? n : 0;
  return { show, sort, offset };
}

// PostgreSQL's C collation orders UTF-8 text by Unicode code point.
function compareText(a: string, b: string): number {
  const left = Array.from(a, c => c.codePointAt(0)!);
  const right = Array.from(b, c => c.codePointAt(0)!);
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    if (left[i] !== right[i]) return left[i]! - right[i]!;
  }
  return left.length - right.length;
}

export function compareFeedItems(a: FeedItem, b: FeedItem, sort: FeedSort): number {
  if (sort === 'loved' && a.loveCount !== b.loveCount) return b.loveCount - a.loveCount;
  const time = compareText(a.updatedAt, b.updatedAt);
  return (sort === 'oldest' ? time : -time)
    || compareText(a.kind, b.kind) || compareText(a.slug, b.slug);
}
