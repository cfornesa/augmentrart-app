import { Router } from 'express';
import type { ReactionTarget } from '../../../core/reactionRules.js';
import type { ReactionStore } from '../../db/reactionStore.js';
import { requireArtist, type ArtistReaders } from '../../requireArtist.js';

export function createReactionRoutes(store: ReactionStore, readers: ArtistReaders) {
  const router = Router();
  for (const [path, target] of [['pieces', 'piece'], ['posts', 'post']] as const) {
    const handle = (loved: boolean) => async (req: import('express').Request, res: import('express').Response) => {
      try {
        const artist = await requireArtist(req, readers);
        if (!('artistId' in artist)) return res.status(artist.status).json({ error: artist.error });
        const count = await store.setLove(artist.artistId, target as ReactionTarget, String(req.params.slug), loved);
        return count === null ? res.status(404).json({ error: 'not_found' }) : res.json({ loved, loveCount: count });
      } catch {
        return res.status(500).json({ error: 'server_error' });
      }
    };
    router.get(`/${path}/:slug/love`, async (req, res) => {
      try {
        const artist = await requireArtist(req, readers);
        if (!('artistId' in artist)) return res.status(artist.status).json({ error: artist.error });
        const love = await store.readLove(artist.artistId, target as ReactionTarget, String(req.params.slug));
        return love === null ? res.status(404).json({ error: 'not_found' }) : res.json(love);
      } catch {
        return res.status(500).json({ error: 'server_error' });
      }
    });
    router.post(`/${path}/:slug/love`, handle(true));
    router.delete(`/${path}/:slug/love`, handle(false));
  }
  return router;
}
