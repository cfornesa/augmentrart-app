import { Router } from 'express';
import { normalizePieceTitle } from '../../../core/pieceRules.js';
import { invalidVersionField } from '../../../core/versionRules.js';
import type { EditorStore } from '../../db/editorStore.js';
import type { OwnerLookup } from '../../db/ownerLookup.js';
import { requireArtist } from '../../requireArtist.js';

export type EditorReaders = { readUserId(request: unknown): Promise<string | null> | string | null; lookup: OwnerLookup; configured: boolean };

export function createEditorRoutes(store: EditorStore, readers: EditorReaders): Router {
  const router = Router();
  async function artistId(request: import('express').Request, response: import('express').Response): Promise<number | null> {
    const result = await requireArtist(request, readers);
    if ('artistId' in result) return result.artistId;
    response.status(result.status).json({ error: result.error });
    return null;
  }
  const notFound = (response: import('express').Response) => response.status(404).json({ error: 'not_found' });
  const serverError = (response: import('express').Response) => response.status(500).json({ error: 'server_error' });

  router.get('/editor/pieces/:slug', async (request, response) => {
    try {
      const id = await artistId(request, response); if (id === null) return;
      const result = await store.read(id, request.params.slug!);
      return result ? response.json(result) : notFound(response);
    } catch { return serverError(response); }
  });
  router.patch('/editor/pieces/:slug', async (request, response) => {
    try {
      const id = await artistId(request, response); if (id === null) return;
      const title = normalizePieceTitle(request.body?.title);
      if (title === null) return response.status(400).json({ error: 'invalid', field: 'title' });
      const piece = await store.rename(id, request.params.slug!, title);
      return piece ? response.json({ piece }) : notFound(response);
    } catch { return serverError(response); }
  });
  router.post('/editor/pieces/:slug/versions', async (request, response) => {
    try {
      const id = await artistId(request, response); if (id === null) return;
      if (!Number.isInteger(request.body?.baseVersionId) || request.body.baseVersionId < 1) return response.status(400).json({ error: 'invalid', field: 'baseVersionId' });
      const field = invalidVersionField(request.body);
      if (field) return response.status(400).json({ error: 'invalid', field });
      const result = await store.save(id, request.params.slug!, request.body.baseVersionId, {
        htmlCode: request.body.htmlCode, cssCode: request.body.cssCode, generatedCode: request.body.generatedCode,
      });
      if (result === 'not_found') return notFound(response);
      if (result === 'stale') return response.status(409).json({ error: 'stale' });
      return response.status(201).json(result);
    } catch { return serverError(response); }
  });
  router.post('/editor/pieces/:slug/undo', async (request, response) => {
    try {
      const id = await artistId(request, response); if (id === null) return;
      const result = await store.undo(id, request.params.slug!);
      if (result === 'not_found') return notFound(response);
      if (result === 'nothing_to_undo') return response.status(409).json({ error: 'nothing_to_undo' });
      return response.json(result);
    } catch { return serverError(response); }
  });
  router.post('/editor/pieces/:slug/restore', async (request, response) => {
    try {
      const id = await artistId(request, response); if (id === null) return;
      if (!Number.isInteger(request.body?.versionId) || request.body.versionId < 1) return response.status(400).json({ error: 'invalid', field: 'versionId' });
      const result = await store.restore(id, request.params.slug!, request.body.versionId);
      if (result === 'not_found') return notFound(response);
      return response.status(201).json(result);
    } catch { return serverError(response); }
  });
  router.delete('/editor/pieces/:slug/versions/:id', async (request, response) => {
    try {
      const id = await artistId(request, response); if (id === null) return;
      const versionId = Number(request.params.id);
      if (!Number.isInteger(versionId) || versionId < 1) return response.status(400).json({ error: 'invalid', field: 'id' });
      const result = await store.softDeleteVersion(id, request.params.slug!, versionId);
      if (result === 'not_found' || result === false) return notFound(response);
      if (result === 'current_version') return response.status(409).json({ error: 'current_version' });
      return response.status(204).end();
    } catch { return serverError(response); }
  });
  return router;
}
