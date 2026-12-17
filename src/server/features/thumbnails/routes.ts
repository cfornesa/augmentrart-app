import { Router, raw } from 'express';
import type { PostgresThumbnailStore } from '../../db/thumbnailStore.js';
import type { FileStorage } from '../../storage/fileStorage.js';
import { makeFileId, makeObjectName } from '../../storage/fileStorage.js';
import { issueFileToken } from '../../fileToken.js';
import { requireArtist, type ArtistReaders } from '../../requireArtist.js';

export const MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024;

// Capture produces PNG. Check the signature and IHDR dimensions before storing.
export function validThumbnail(bytes: unknown): bytes is Buffer {
  if (!Buffer.isBuffer(bytes) || bytes.length < 33 || bytes.length > MAX_THUMBNAIL_BYTES) return false;
  if (!bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ||
      bytes.readUInt32BE(8) !== 13 || bytes.toString('ascii', 12, 16) !== 'IHDR') return false;
  const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
  if (!width || !height || width > 640 || height > 640) return false;
  let offset = 8, hasImage = false;
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    if (length > bytes.length - offset - 12) return false;
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    if (type === 'IDAT' && length > 0) hasImage = true;
    offset += length + 12;
    if (type === 'IEND') return length === 0 && hasImage && offset === bytes.length;
  }
  return false;
}

export function createThumbnailRoutes(store: PostgresThumbnailStore, storage: FileStorage, readers: ArtistReaders,
  adminUserId?: string, secret = process.env.CLERK_SECRET_KEY) {
  const router = Router();
  async function admin(request: import('express').Request, response: import('express').Response) {
    const id = await readers.readUserId(request);
    if (!adminUserId || !id || id !== adminUserId) {
      response.status(403).json({ error: 'forbidden' }); return false;
    }
    return true;
  }
  router.get('/thumbnails', async (request, response) => {
    try {
      if (!await admin(request, response)) return;
      const after = Number(request.query.after ?? 0);
      if (!Number.isSafeInteger(after) || after < 0) return response.status(400).json({ error: 'invalid' });
      return response.json({ candidate: await store.nextPublished(after) });
    } catch { return response.status(500).json({ error: 'server_error' }); }
  });
  router.get('/thumbnails/:versionId', async (request, response) => {
    try {
      const artist = await requireArtist(request, readers);
      if (!('artistId' in artist)) return response.status(artist.status).json({ error: artist.error });
      const id = await store.reference(Number(request.params.versionId), artist.artistId);
      return response.json({ url: id && secret ? `/files/${id}?access=${encodeURIComponent(issueFileToken(id, secret))}` : null });
    } catch { return response.status(500).json({ error: 'server_error' }); }
  });
  router.post('/thumbnails/:versionId', raw({ type: '*/*', limit: MAX_THUMBNAIL_BYTES }), async (request, response) => {
    try {
      const versionId = Number(request.params.versionId);
      if (!Number.isSafeInteger(versionId) || versionId < 1) return response.status(400).json({ error: 'invalid' });
      const backfill = request.query.backfill === '1';
      let artistId: number;
      if (backfill) {
        if (!await admin(request, response)) return;
        const owner = await store.owner(versionId, true);
        if (owner === null) return response.status(404).json({ error: 'not_found' });
        artistId = owner;
      } else {
        const artist = await requireArtist(request, readers);
        if (!('artistId' in artist)) return response.status(artist.status).json({ error: artist.error });
        const owner = await store.owner(versionId, false);
        if (owner !== artist.artistId) return response.status(404).json({ error: 'not_found' });
        artistId = owner;
      }
      if (!validThumbnail(request.body)) return response.status(415).json({ error: 'wrong_type' });
      const id = makeFileId(), objectName = makeObjectName(artistId, id, 'png');
      await storage.put(objectName, request.body);
      const saved = await store.save(versionId, { id, artistId, objectName, role: 'image', contentType: 'image/png',
        sizeBytes: request.body.length, originalName: 'Thumbnail' }, backfill);
      if (!saved) { await storage.remove(objectName); return response.status(409).json({ error: 'already_saved' }); }
      return response.status(201).json({ id, sizeBytes: request.body.length });
    } catch { return response.status(500).json({ error: 'server_error' }); }
  });
  return router;
}
