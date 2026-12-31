import { Router } from 'express';
import { artistIdOrRespond, type ArtistReaders } from '../../requireArtist.js';
import { ForkStore, forkInput } from '../../db/forkStore.js';

export function createForkRoutes(store: ForkStore, readers: ArtistReaders) {
  const router=Router();
  router.post('/pieces/:slug/fork', async (req,res)=>{
    try {
      const artist=await artistIdOrRespond(req,res,readers);
      if (artist===null) return;
      const input=forkInput(req.body);
      if (!input) return res.status(400).json({error:'invalid_viewer_state'});
      const result=await store.fork(req.params.slug!,artist,input);
      if (result==='not_found') return res.status(404).json({error:result});
      if (result==='fork_disabled') return res.status(403).json({error:result});
      if (result==='invalid_viewer_state') return res.status(400).json({error:result});
      return res.status(201).json(result);
    } catch { return res.status(503).json({error:'fork_unavailable'}); }
  });
  return router;
}
