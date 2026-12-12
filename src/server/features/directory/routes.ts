import { Router } from 'express';
import type { DirectoryStore } from '../../db/directoryStore.js';

export function createDirectoryRoutes(store: DirectoryStore): Router {
  const router = Router();
  router.get('/directory', async (_request, response) => {
    response.set('Cache-Control', 'no-store');
    try {
      response.json({ artists: await store.listListedArtists() });
    } catch (error) {
      console.error('GET /directory failed', error);
      response.status(500).json({ error: 'server_error' });
    }
  });
  return router;
}
