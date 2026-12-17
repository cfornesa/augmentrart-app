import { apiFetch } from '../../request.js';
import type { FeedOptions, FeedPage } from '../../../core/feedRules';

export async function fetchFeed({ show, sort, offset }: FeedOptions): Promise<FeedPage> {
  const query = new URLSearchParams({ show, sort, offset: String(offset) });
  const response = await apiFetch(`/api/feed?${query}`);
  if (!response.ok) throw new Error('feed_request_failed');
  return response.json() as Promise<FeedPage>;
}
