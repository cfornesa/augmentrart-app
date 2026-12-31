import { Router } from 'express';
import { validAdditions } from '../../../core/pieceAdditions.js';
import { artistIdOrRespond, type ArtistReaders } from '../../requireArtist.js';
import type { PostgresAdditionsStore } from '../../db/additionsStore.js';
import { validDrawingPng } from '../../db/photoDrawingRules.js';
import { makeFileId, makeObjectName, type FileStorage } from '../../storage/fileStorage.js';

export function createAdditionsRoutes(store: PostgresAdditionsStore, readers: ArtistReaders, storage?: FileStorage) {
  const router = Router();
  router.get('/pieces/:slug/additions/files', async (req,res) => {
    try { return res.json({files:await store.pieceFiles(req.params.slug!)}); }
    catch { return res.status(500).json({error:'server_error'}); }
  });
  router.get('/pieces/:slug/additions', async (req,res) => {
    try {
      let artist: number | null = null;
      if (readers.configured) {
        const user = await readers.readUserId(req);
        const owner = user ? await readers.lookup.findArtistByClerkUserId(user) : null;
        if (owner && !owner.deleted) artist = owner.id;
      }
      const result = await store.read(req.params.slug!,artist);
      res.set('Cache-Control','private, no-store');
      return result ? res.json(result) : res.status(404).json({ error:'not_found' });
    } catch { return res.status(500).json({ error:'server_error' }); }
  });
  router.post('/pieces/:slug/additions', async (req,res) => {
    let objectName: string | undefined;
    try {
      const artist = await artistIdOrRespond(req,res,readers); if (artist === null) return;
      const { revision, record, thumbnail } = req.body ?? {};
      if (!Number.isSafeInteger(revision) || revision < 0 || !validAdditions(record))
        return res.status(400).json({ error:'invalid_additions' });
      let file;
      if (thumbnail !== undefined) {
        if (!storage || typeof thumbnail !== 'string' || thumbnail.length > 2800000)
          return res.status(400).json({ error:'invalid_thumbnail' });
        const bytes = Buffer.from(thumbnail,'base64');
        if (!validDrawingPng(bytes) || bytes.readUInt32BE(16) > 640 || bytes.readUInt32BE(20) > 640)
          return res.status(400).json({ error:'invalid_thumbnail' });
        const id = makeFileId(); objectName = makeObjectName(artist,id,'png');
        await storage.put(objectName,bytes);
        file = { id, artistId:artist, objectName, role:'image' as const, contentType:'image/png' as const, sizeBytes:bytes.length, originalName:'Thumbnail' };
      }
      const result = await store.save(req.params.slug!,artist,revision,record,file);
      if (objectName && (typeof result === 'string' || !result.usedThumbnail)) { await storage!.remove(objectName); objectName = undefined; }
      if (result === 'not_found') return res.status(404).json({ error:result });
      if (result === 'forbidden') return res.status(403).json({ error:result });
      if (result === 'stale') return res.status(409).json({ error:result, message:'Someone saved a newer drawing. Reload to see it.' });
      if (result === 'capture_required') return res.status(409).json({ error:result });
      if (result === 'invalid') return res.status(400).json({ error:'invalid_additions' });
      return res.json(result);
    } catch {
      if (objectName && storage) await storage.remove(objectName).catch(() => {});
      return res.status(500).json({ error:'server_error' });
    }
  });
  return router;
}
