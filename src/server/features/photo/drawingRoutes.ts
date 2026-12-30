import { Router } from 'express';
import { artistIdOrRespond, type ArtistReaders } from '../../requireArtist.js';
import type { PhotoDrawingStore } from '../../db/photoDrawingStore.js';
import { validDrawingPng } from '../../db/photoDrawingRules.js';
import { validDrawingData, validPngSize } from '../../../core/photoDrawingSession.js';

function png(value: unknown): Buffer | null {
  if (!validPngSize(value)) return null;
  const bytes = Buffer.from(value, 'base64');
  return validDrawingPng(bytes) ? bytes : null;
}
export function createDrawingRoutes(store: PhotoDrawingStore, readers: ArtistReaders) {
  const router = Router();
  router.get('/photo/pieces/:slug/drawing', async (req, res) => {
    try {
      let artist: number | null = null;
      if (readers.configured) {
        const user = await readers.readUserId(req);
        if (user) {
          const found = await readers.lookup.findArtistByClerkUserId(user);
          if (found && !found.deleted) artist = found.id;
        }
      }
      const drawing = await store.read(req.params.slug!, artist);
      res.set('Cache-Control', 'private, no-store');
      if (!drawing) return res.status(404).json({ error: 'not_found' });
      if ((drawing.png && drawing.png.length > 2097152) || (drawing.base && drawing.base.length > 2097152) ||
          !validDrawingData(drawing)) return res.status(500).json({ error: 'invalid_drawing' });
      return res.json({ ...drawing, png: drawing.png?.toString('base64') ?? null, base: drawing.base?.toString('base64') ?? null });
    } catch { return res.status(500).json({ error: 'server_error' }); }
  });
  router.post('/photo/pieces/:slug/drawing', async (req, res) => {
    try {
      const artist = await artistIdOrRespond(req, res, readers); if (artist === null) return;
      const revision = req.get('X-Drawing-Revision'), photoId = req.get('X-Photo-File-Id');
      const body = req.body as Record<string, unknown>;
      if (!photoId || !/^[a-f0-9]{32}$/.test(photoId) || !revision || !/^\d+$/.test(revision) ||
          !Number.isSafeInteger(Number(revision)) || !validDrawingData(body))
        return res.status(400).json({ error: 'invalid_drawing' });
      const flat = png(req.body.png);
      const base = req.body.base === 'keep' || req.body.base === 'none' ? req.body.base : png(req.body.base);
      if (!flat || !base) return res.status(400).json({ error: 'invalid_drawing' });
      const { marks, baseErase, baseHidden, baseTransform, background } = body;
      const result = await store.save(req.params.slug!, artist, Number(revision),
        { png: flat, base, marks, baseErase, baseHidden, baseTransform, background, folders: body.folders, layerOrder: body.layerOrder, baseFolderId: body.baseFolderId, baseOpacity: body.baseOpacity, rootOrder: body.rootOrder, baseRemoved: body.baseRemoved } as import('../../db/photoDrawingStore.js').DrawingSave, photoId);
      if (result === 'not_found') return res.status(404).json({ error: result });
      if (result === 'forbidden') return res.status(403).json({ error: result });
      if (result === 'stale') return res.status(409).json({ error: result });
      return res.json({ revision: Number(revision) + 1 });
    } catch { return res.status(500).json({ error: 'server_error' }); }
  });
  router.delete('/photo/pieces/:slug/drawing', async (req, res) => {
    try {
      const artist = await artistIdOrRespond(req, res, readers); if (artist === null) return;
      const result = await store.clear(req.params.slug!, artist);
      if (result === 'not_found') return res.status(404).json({ error: result });
      if (result === 'forbidden') return res.status(403).json({ error: result });
      return res.status(204).end();
    } catch { return res.status(500).json({ error: 'server_error' }); }
  });
  return router;
}
