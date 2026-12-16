import { Router } from 'express';
import { validPostText } from '../../../core/postRules.js';
import type { PostStore } from '../../db/postStore.js';
import { requireArtist } from '../../requireArtist.js';
import type { OwnerLookup } from '../../db/ownerLookup.js';

export function createPostRoutes(store: PostStore, readers: {
  readUserId(request: unknown): Promise<string | null> | string | null; lookup: OwnerLookup; configured: boolean;
}) {
  const router = Router();
  const missing = (r: import('express').Response) => r.status(404).json({ error: 'not_found' });
  const invalid = (r: import('express').Response) => r.status(400).json({ error: 'invalid' });
  const fail = (r: import('express').Response) => r.status(500).json({ error: 'server_error' });
  async function owner(req: import('express').Request, res: import('express').Response) {
    const result = await requireArtist(req, readers);
    if ('artistId' in result) return result.artistId;
    res.status(result.status).json({ error: result.error });
    return null;
  }
  router.get('/posts/:slug', async (req,res) => {
    try { const post = await store.read(null,String(req.params.slug)); return post ? res.json({ post }) : missing(res); } catch { return fail(res); }
  });
  router.get('/writing/posts', async (req,res) => {
    try { const id = await owner(req,res); if (id !== null) return res.json({ posts: await store.list(id) }); } catch { return fail(res); }
  });
  router.post('/writing/posts', async (req,res) => {
    try {
      const id = await owner(req,res); if (id === null) return;
      if (!validPostText(req.body)) return invalid(res);
      const post = await store.create(id,req.body);
      return post === 'invalid_piece' ? invalid(res) : res.status(201).json({ post });
    } catch { return fail(res); }
  });
  router.get('/writing/posts/:slug', async (req,res) => {
    try { const id = await owner(req,res); if (id === null) return;
      const post = await store.read(id,String(req.params.slug)); return post ? res.json({ post }) : missing(res);
    } catch { return fail(res); }
  });
  router.delete('/writing/posts/:slug', async (req,res) => {
    try { const id = await owner(req,res); if (id === null) return;
      return await store.remove(id,String(req.params.slug)) ? res.json({ deleted: true }) : missing(res);
    } catch { return fail(res); }
  });
  for (const operation of ['versions','status'] as const) {
    router.post('/writing/posts/:slug/' + operation, async (req,res) => {
      try {
        const id = await owner(req,res); if (id === null) return;
        if (!await store.read(id,String(req.params.slug))) return missing(res);
        const { versionId, to } = req.body ?? {};
        if (!Number.isSafeInteger(versionId) || versionId < 1) return invalid(res);
        if (operation === 'versions' ? !validPostText(req.body) : !['draft','published'].includes(to)) return invalid(res);
        const result = await store.change(id,String(req.params.slug),versionId,operation === 'versions' ? req.body : undefined,operation === 'status' ? to : undefined);
        if (result === 'not_found') return missing(res);
        if (result === 'stale') return res.status(409).json({ error: 'stale' });
        if (result === 'invalid_piece') return invalid(res);
        return res.json({ post: result });
      } catch { return fail(res); }
    });
  }
  return router;
}
