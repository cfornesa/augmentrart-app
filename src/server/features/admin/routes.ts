import { roomLook, validRoomLook } from '../../../core/roomLook.js';
import { Router } from 'express';
import type { AdminStore } from '../../db/adminStore.js';

export type AdminReaders = {
  readUserId(request: unknown): Promise<string | null> | string | null;
  adminUserId?: string;
};

export function createAdminRoutes(store: AdminStore, readers: AdminReaders): Router {
  const router = Router();
  async function authorize(request: import('express').Request, response: import('express').Response): Promise<boolean> {
    if (!readers.adminUserId) { response.status(503).json({ error: 'admin_not_configured' }); return false; }
    const userId = await readers.readUserId(request);
    if (!userId) { response.status(401).json({ error: 'unauthorized' }); return false; }
    if (userId !== readers.adminUserId) { response.status(403).json({ error: 'forbidden' }); return false; }
    return true;
  }
  const serverError = (response: import('express').Response) => response.status(500).json({ error: 'server_error' });

  router.get('/platform-room-look', async (_request, response) => {
    try { return response.json({ look: roomLook(await store.getRoomLook()) }); }
    catch { return serverError(response); }
  });
  router.put('/admin/room-look', async (request, response) => {
    try {
      if (!await authorize(request, response)) return;
      if (!validRoomLook(request.body)) return response.status(400).json({ error: 'invalid' });
      const look = roomLook(request.body);
      await store.saveRoomLook(look);
      return response.json({ look });
    } catch { return serverError(response); }
  });
  router.get('/admin/me', async (request, response) => {
    try { if (await authorize(request, response)) return response.json({ admin: true }); }
    catch { return serverError(response); }
  });
  router.get('/admin/artists', async (request, response) => {
    try { if (await authorize(request, response)) return response.json({ artists: await store.listArtists() }); }
    catch { return serverError(response); }
  });
  router.get('/admin/pieces', async (request, response) => {
    try { if (await authorize(request, response)) return response.json({ pieces: await store.listPieces() }); }
    catch { return serverError(response); }
  });
  router.patch('/admin/artists/:slug', async (request, response) => {
    try {
      if (!await authorize(request, response)) return;
      if (typeof request.body?.deleted !== 'boolean' || Object.keys(request.body).some((key) => key !== 'deleted')) return response.status(400).json({ error: 'invalid' });
      const result = await store.setArtistDeleted(request.params.slug!, request.body.deleted);
      return result ? response.json({ artist: result }) : response.status(404).json({ error: 'not_found' });
    } catch { return serverError(response); }
  });
  router.patch('/admin/pieces/:slug', async (request, response) => {
    try {
      if (!await authorize(request, response)) return;
      if (typeof request.body?.deleted !== 'boolean' || Object.keys(request.body).some((key) => key !== 'deleted')) return response.status(400).json({ error: 'invalid' });
      const result = await store.setPieceDeleted(request.params.slug!, request.body.deleted);
      return result ? response.json({ piece: result }) : response.status(404).json({ error: 'not_found' });
    } catch { return serverError(response); }
  });
  router.get('/admin/posts', async (request,response) => {
    try { if (await authorize(request,response)) return response.json({ posts: await store.listPosts() }); }
    catch { return serverError(response); }
  });
  router.patch('/admin/posts/:slug', async (request,response) => {
    try {
      if (!await authorize(request,response)) return;
      if (typeof request.body?.deleted !== 'boolean' || Object.keys(request.body).some(key => key !== 'deleted')) return response.status(400).json({ error:'invalid' });
      const post = await store.setPostDeleted(request.params.slug!,request.body.deleted);
      return post ? response.json({ post }) : response.status(404).json({ error:'not_found' });
    } catch { return serverError(response); }
  });
  router.use((_request, response) => response.status(404).json({ error: 'not_found' }));
  return router;
}
