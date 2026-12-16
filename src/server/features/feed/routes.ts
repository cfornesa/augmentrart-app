import { Router } from 'express';
import { feedOptions } from '../../../core/feedRules.js';
import type { FeedStore } from '../../db/feedStore.js';

export function createFeedRoutes(store: FeedStore): Router {
  const router = Router();
  router.get('/feed', async (request, response) => {
    response.set('Cache-Control', 'no-store');
    try {
      response.json(await store.list(feedOptions(request.query)));
    } catch (error) {
      console.error('GET /feed failed', error);
      response.status(500).json({ error: 'server_error' });
    }
  });
  return router;
}
