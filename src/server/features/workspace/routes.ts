import { Router } from 'express';
import { normalizePieceTitle } from '../../../core/pieceRules.js';
import { DuplicatePieceTitleError } from '../../db/workspaceStore.js';
import { findTemplate } from '../../../core/templates/index.js';
import { artistIdOrRespond, type ArtistReaders } from '../../requireArtist.js';
import type { WorkspaceStore } from '../../db/workspaceStore.js';

export function createWorkspaceRoutes(store: WorkspaceStore, readers: ArtistReaders): Router {
  const router = Router();

  const artistId = (request: import('express').Request, response: import('express').Response) => artistIdOrRespond(request, response, readers);

  router.get('/workspace/pieces', async (request, response) => {
    try {
      const id = await artistId(request, response);
      if (id === null) return;
      response.json({ pieces: await store.listOwnPieces(id) });
    } catch (error) {
      console.error('GET /workspace/pieces failed', error);
      response.status(500).json({ error: 'server_error' });
    }
  });

  router.post('/workspace/pieces', async (request, response) => {
    try {
      const id = await artistId(request, response);
      if (id === null) return;
      const templateId = request.body?.templateId === undefined ? 'blank' : request.body.templateId;
      const template = findTemplate(templateId);
      if (!template) return response.status(400).json({ error: 'invalid', field: 'templateId' });
      const title = normalizePieceTitle(request.body?.title ?? `${template.label} piece`);
      if (title === null) return response.status(400).json({ error: 'invalid', field: 'title' });
      const typedTitle = typeof request.body?.title === 'string' && request.body.title.trim() !== '';
      response.status(201).json({ piece: await store.createDraft(id, title, template.id, undefined, typedTitle) });
    } catch (error) {
      if (error instanceof DuplicatePieceTitleError) return response.status(409).json({ error: 'duplicate_title', title: error.title });
      console.error('POST /workspace/pieces failed', error);
      response.status(500).json({ error: 'server_error' });
    }
  });

  router.delete('/workspace/pieces/:slug', async (request, response) => {
    try {
      const id = await artistId(request, response);
      if (id === null) return;
      if (!await store.softDeleteOwnPiece(id, request.params.slug!)) return response.status(404).json({ error: 'not_found' });
      response.status(204).end();
    } catch (error) {
      console.error('DELETE /workspace/pieces/:slug failed', error);
      response.status(500).json({ error: 'server_error' });
    }
  });
  return router;
}
