import { Router } from 'express';
import { invalidVersionField } from '../../../core/versionRules.js';
import { canPublish, isAllowedStatusMove, isValidDescription } from '../../../core/publishRules.js';
import type { PublishingStore } from '../../db/publishingStore.js';
import type { OwnerLookup } from '../../db/ownerLookup.js';
import { requireArtist } from '../../requireArtist.js';

export type PublishingReaders = { readUserId(request: unknown): Promise<string | null> | string | null; lookup: OwnerLookup; configured: boolean };

export function createPublishingRoutes(store: PublishingStore, readers: PublishingReaders): Router {
  const router = Router();
  async function artistId(request: import('express').Request, response: import('express').Response): Promise<number | null> {
    const result = await requireArtist(request, readers);
    if ('artistId' in result) return result.artistId;
    response.status(result.status).json({ error: result.error });
    return null;
  }
  const notFound = (response: import('express').Response) => response.status(404).json({ error: 'not_found' });
  const serverError = (response: import('express').Response) => response.status(500).json({ error: 'server_error' });

  router.get('/publishing/pieces/:slug', async (request, response) => {
    try {
      const id = await artistId(request, response); if (id === null) return;
      const result = await store.read(id, request.params.slug!);
      return result ? response.json({ piece: { slug: result.slug, title: result.title, description: result.description, status: result.status } }) : notFound(response);
    } catch { return serverError(response); }
  });
  router.post('/publishing/pieces/:slug/status', async (request, response) => {
    try {
      const id = await artistId(request, response); if (id === null) return;
      if (!['draft', 'active', 'archived'].includes(request.body?.to)) return response.status(400).json({ error: 'invalid', field: 'to' });
      if (request.body?.description !== undefined && !isValidDescription(request.body.description)) return response.status(400).json({ error: 'invalid', field: 'description' });
      const current = await store.read(id, request.params.slug!);
      if (!current) return notFound(response);
      if (!isAllowedStatusMove(current.status, request.body.to)) return response.status(409).json({ error: 'not_allowed' });
      if (request.body.to === 'active' && !canPublish(current.currentVersionId)) return response.status(409).json({ error: 'not_allowed' });
      const result = await store.changeStatus(id, request.params.slug!, request.body.to, request.body.description);
      if (result === 'not_found') return notFound(response);
      if (result === 'not_allowed' || result === 'missing_version') return response.status(409).json({ error: 'not_allowed' });
      return response.json({ piece: result });
    } catch { return serverError(response); }
  });
  router.post('/publishing/pieces/:slug/save-and-publish', async (request, response) => {
    try {
      const id = await artistId(request, response); if (id === null) return;
      const baseVersionId = request.body?.baseVersionId;
      if (!Number.isInteger(baseVersionId) || baseVersionId < 1) return response.status(400).json({ error: 'invalid', field: 'baseVersionId' });
      const field = invalidVersionField(request.body);
      if (field) return response.status(400).json({ error: 'invalid', field });
      const result = await store.saveAndPublish(id, request.params.slug!, baseVersionId, request.body);
      if (result === 'not_found') return notFound(response);
      if (result === 'stale' || result === 'not_allowed') return response.status(409).json({ error: result });
      return response.json({ piece: result });
    } catch { return serverError(response); }
  });
  router.patch('/publishing/pieces/:slug', async (request, response) => {
    try {
      const id = await artistId(request, response); if (id === null) return;
      if (!isValidDescription(request.body?.description)) return response.status(400).json({ error: 'invalid', field: 'description' });
      const result = await store.changeDescription(id, request.params.slug!, request.body.description);
      return result ? response.json({ piece: result }) : notFound(response);
    } catch { return serverError(response); }
  });
  return router;
}
