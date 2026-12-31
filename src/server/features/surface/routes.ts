import { Router } from 'express';
import { validSurface } from '../../../core/pieceSurface.js';
import { validPngSize } from '../../../core/photoDrawingSession.js';
import { validDrawingPng } from '../../db/photoDrawingRules.js';
import type { PostgresSurfaceStore } from '../../db/surfaceStore.js';
import { artistIdOrRespond, type ArtistReaders } from '../../requireArtist.js';
import { makeFileId, makeObjectName, type FileStorage } from '../../storage/fileStorage.js';

export function createSurfaceRoutes(store: PostgresSurfaceStore, readers: ArtistReaders, storage?: FileStorage) {
  const router = Router();
  router.get('/pieces/:slug/surface',async (req,res) => {
    try {
      const user = readers.configured ? await readers.readUserId(req) : null;
      const owner = user ? await readers.lookup.findArtistByClerkUserId(user) : null;
      const result = await store.read(req.params.slug!,owner && !owner.deleted ? owner.id : null);
      res.set('Cache-Control','private, no-store');
      return result ? res.json(result) : res.status(404).json({error:'not_found'});
    } catch { return res.status(500).json({error:'server_error'}); }
  });
  router.post('/pieces/:slug/surface',async (req,res) => {
    let objectName: string | undefined;
    try {
      const artist = await artistIdOrRespond(req,res,readers); if (artist === null) return;
      const {revision,record,png,thumbnail} = req.body ?? {};
      if (!Number.isSafeInteger(revision) || revision < 0 || !validSurface(record) || !validPngSize(png))
        return res.status(400).json({error:'invalid_surface'});
      const bytes = Buffer.from(png,'base64');
      if (!validDrawingPng(bytes) || ![[1600,1200],[1200,900],[800,600]].some(([w,h]) => bytes.readUInt32BE(16) === w && bytes.readUInt32BE(20) === h))
        return res.status(400).json({error:'invalid_surface'});
      let file;
      if (thumbnail !== undefined) {
        if (!storage || !validPngSize(thumbnail)) return res.status(400).json({error:'invalid_thumbnail'});
        const image = Buffer.from(thumbnail,'base64');
        if (!validDrawingPng(image) || image.readUInt32BE(16)>640 || image.readUInt32BE(20)>640)
          return res.status(400).json({error:'invalid_thumbnail'});
        const id = makeFileId(); objectName = makeObjectName(artist,id,'png');
        await storage.put(objectName,image);
        file = {id,artistId:artist,objectName,role:'image' as const,contentType:'image/png' as const,sizeBytes:image.length,originalName:'Thumbnail'};
      }
      const result = await store.save(req.params.slug!,artist,revision,record,bytes,file);
      if (objectName && (typeof result === 'string' || !result.usedThumbnail)) { await storage!.remove(objectName); objectName=undefined; }
      if (typeof result === 'string') {
        const status = {invalid:400,not_found:404,forbidden:403,stale:409,capture_required:409}[result];
        return res.status(status).json({error:result});
      }
      return res.json(result);
    } catch {
      if (objectName && storage) await storage.remove(objectName).catch(() => {});
      return res.status(500).json({error:'server_error'});
    }
  });
  router.delete('/pieces/:slug/surface',async (req,res) => {
    try {
      const artist = await artistIdOrRespond(req,res,readers); if (artist === null) return;
      const result = await store.clear(req.params.slug!,artist);
      if (result !== 'cleared') return res.status(result === 'forbidden' ? 403 : 404).json({error:result});
      return res.status(204).end();
    } catch { return res.status(500).json({error:'server_error'}); }
  });
  return router;
}
