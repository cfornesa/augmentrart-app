import { confirmationFields, detailsFields, mediaState } from '../../../core/mediaRules.js';
import type { Store } from '../../db/store.js';
import { isGalleryAtmosphere } from '../../../core/galleryAtmosphere.js';
import { Router, raw, json } from 'express';
import { inspectUploadBytes, MAX_UPLOAD_BYTES, trimUploadName, type UploadRole } from '../../../core/uploadRules.js';
import type { FileStore, LibraryQuery } from '../../db/fileStore.js';
import type { OwnerLookup } from '../../db/ownerLookup.js';
import { makeFileId, makeObjectName, type FileStorage } from '../../storage/fileStorage.js';
import { requireArtist } from '../../requireArtist.js';
import { checkFileToken, issueFileToken } from '../../fileToken.js';

export type UploadReaders = { readUserId(request: unknown): Promise<string | null> | string | null; lookup: OwnerLookup; configured: boolean };

function publicFile(file: import('../../db/fileStore.js').FileRecord) {
  return { id: file.id, name: file.originalName, role: file.role, contentType: file.contentType, sizeBytes: file.sizeBytes, createdAt: file.createdAt, title: file.title ?? null, description: file.description ?? '', altText: file.altText ?? null, hasPrevious: file.hasPrevious ?? false,
    state: mediaState(file.role, file.confirmedAt) };
}

export function createUploadRoutes(store: FileStore | undefined, storage: FileStorage | undefined, readers: UploadReaders, secret = process.env.CLERK_SECRET_KEY, artists?: Store) {
  const router = Router();
  const guard = async (request: import('express').Request, response: import('express').Response, next: import('express').NextFunction) => {
    try {
      const result = await requireArtist(request, readers);
      if (!('artistId' in result)) return response.status(result.status).json({ error: result.error });
      response.locals.artistId = result.artistId;
      return next();
    } catch { return response.status(500).json({ error: 'server_error' }); }
  };

  router.get('/uploads/atmosphere/:slug', guard, async (request, response) => {
    if (!artists?.getOwnedAtmosphere) return response.status(503).json({ error: 'storage_unavailable' });
    try {
      const result = await artists.getOwnedAtmosphere(response.locals.artistId as number, String(request.params.slug));
      return result ? response.json(result) : response.status(404).json({ error: 'not_found' });
    } catch { return response.status(500).json({ error: 'server_error' }); }
  });
  router.put('/uploads/atmosphere/:slug', guard, json({ limit: '8kb' }), async (request, response) => {
    if (!artists?.setOwnedAtmosphere) return response.status(503).json({ error: 'storage_unavailable' });
    const value: unknown = request.body?.atmosphere;
    if (value !== null && !isGalleryAtmosphere(value)) return response.status(400).json({ error: 'invalid' });
    try {
      const saved = await artists.setOwnedAtmosphere(response.locals.artistId as number, String(request.params.slug), value);
      return saved ? response.json({ atmosphere: value }) : response.status(404).json({ error: 'not_found' });
    } catch { return response.status(500).json({ error: 'server_error' }); }
  });

  router.post('/uploads', guard, raw({ type: '*/*', limit: MAX_UPLOAD_BYTES }), async (request, response) => {
    const role = request.query.role;
    if (role !== 'image' && role !== 'model' && role !== 'audio') return response.status(400).json({ error: 'invalid', field: 'role' });
    const bytes = request.body;
    if (!Buffer.isBuffer(bytes) || bytes.length === 0) return response.status(415).json({ error: 'wrong_type' });
    const inspected = inspectUploadBytes(bytes);
    if ('error' in inspected) return response.status(415).json({ error: inspected.error });
    if (inspected.file.role !== role) return response.status(415).json({ error: 'role_mismatch' });
    if (!store || !storage) return response.status(503).json({ error: 'storage_unavailable' });
    const artistId = response.locals.artistId as number;
    const originalName = trimUploadName(request.query.name);
    try {
      if (request.query.again !== '1' && await store.hasDuplicate(artistId, originalName, bytes.length))
        return response.status(409).json({ error: 'possible_duplicate' });
    } catch { return response.status(500).json({ error: 'server_error' }); }
    const id = makeFileId();
    const objectName = makeObjectName(artistId, id, inspected.file.extension);
    try {
      await storage.put(objectName, bytes);
    } catch { return response.status(503).json({ error: 'storage_unavailable' }); }
    try {
      const file = await store.insert({
        id, artistId, objectName, role: role as UploadRole, contentType: inspected.file.contentType,
        sizeBytes: bytes.length, originalName,
      });
      return response.status(201).json({ file: publicFile(file) });
    } catch {
      try { await storage.remove(objectName); } catch { /* preserve the database failure response */ }
      return response.status(500).json({ error: 'server_error' });
    }
  });

  router.post('/uploads/:id/details', guard, json({ limit: '8kb' }), async (request, response) => {
    if (!store) return response.status(503).json({ error: 'storage_unavailable' });
    const id = request.params.id;
    if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)) return response.status(404).json({ error: 'not_found' });
    try {
      const current = await store.findLiveForLiveArtist(id);
      if (!current || current.artistId !== response.locals.artistId || await store.isThumbnail(id)) return response.status(404).json({ error: 'not_found' });
      const fields = detailsFields(request.body, current.role);
      if (!fields) return response.status(400).json({ error: 'invalid' });
      const file = await store.updateDetails(id, current.artistId, fields.title, fields.description, fields.altText);
      return file ? response.json({ file: publicFile(file) }) : response.status(404).json({ error: 'not_found' });
    } catch { return response.status(500).json({ error: 'server_error' }); }
  });

  router.put('/uploads/:id/content', guard, raw({ type: '*/*', limit: MAX_UPLOAD_BYTES }), async (request, response) => {
    if (!store || !storage) return response.status(503).json({ error: 'storage_unavailable' });
    const id = request.params.id;
    if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)) return response.status(404).json({ error: 'not_found' });
    const bytes = request.body;
    if (!Buffer.isBuffer(bytes) || !bytes.length) return response.status(415).json({ error: 'wrong_type' });
    const inspected = inspectUploadBytes(bytes);
    if ('error' in inspected) return response.status(415).json({ error: inspected.error });
    try {
      const current = await store.findLiveForLiveArtist(id);
      if (!current || current.artistId !== response.locals.artistId || await store.isThumbnail(id)) return response.status(404).json({ error: 'not_found' });
      if (current.role !== inspected.file.role) return response.status(415).json({ error: 'role_mismatch' });
      const objectName = makeObjectName(current.artistId, makeFileId(), inspected.file.extension);
      try { await storage.put(objectName, bytes); } catch { return response.status(503).json({ error: 'storage_unavailable' }); }
      const file = await store.replaceContent(id, current.artistId, { objectName, contentType: inspected.file.contentType, sizeBytes: bytes.length, originalName: trimUploadName(request.query.name) || current.originalName });
      return file ? response.json({ file: publicFile(file) }) : response.status(404).json({ error: 'not_found' });
    } catch { return response.status(500).json({ error: 'server_error' }); }
  });

  router.post('/uploads/:id/restore', guard, async (request, response) => {
    if (!store) return response.status(503).json({ error: 'storage_unavailable' });
    const id = request.params.id;
    if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)) return response.status(404).json({ error: 'not_found' });
    try {
      const file = await store.restorePrevious(id, response.locals.artistId as number);
      return file ? response.json({ file: publicFile(file) }) : response.status(404).json({ error: 'not_found' });
    } catch { return response.status(500).json({ error: 'server_error' }); }
  });

  router.get('/uploads', guard, async (request, response) => {
    if (!store || !storage) return response.status(503).json({ error: 'storage_unavailable' });
    try {
        const { kind, state, q, sort, offset, ids, limit } = request.query;
        const selected = typeof ids === 'string' ? ids.split(',') : undefined;
        if (Object.keys(request.query).some(key => !['kind', 'state', 'q', 'sort', 'offset', 'ids', 'limit'].includes(key)) ||
            (kind !== undefined && kind !== 'image' && kind !== 'model' && kind !== 'audio' && kind !== 'image,model') ||
            (state !== undefined && state !== 'ready' && state !== 'draft') ||
            (sort !== undefined && sort !== 'date' && sort !== 'name' && sort !== 'size') ||
            (q !== undefined && (typeof q !== 'string' || q.length > 120)) ||
            (offset !== undefined && (typeof offset !== 'string' || !/^\d+$/.test(offset) || !Number.isSafeInteger(Number(offset)))) ||
            (ids !== undefined && (!selected || selected.length > 100 || selected.some(id => !/^[a-f0-9]{32}$/.test(id)))) ||
            (limit !== undefined && (limit !== '100' || kind !== 'audio' || ids !== undefined)))
          return response.status(400).json({ error: 'invalid' });
        const query: LibraryQuery = { kind, state, q, sort, offset: offset === undefined ? 0 : Number(offset), ids: selected, limit: limit === '100' ? 100 : undefined };
        const page = await store.listLibrary(response.locals.artistId as number, query);
        return response.json({ files: page.files.map(file => ({ ...publicFile(file), usedIn: file.usedIn, access: issueFileToken(file.id, secret ?? '') })), total: page.total, maxBytes: MAX_UPLOAD_BYTES });
    } catch { return response.status(500).json({ error: 'server_error' }); }
  });
  router.post('/uploads/:id/confirm', guard, json({ limit: '8kb' }), async (request, response) => {
    if (!store) return response.status(503).json({ error: 'storage_unavailable' });
    const id = request.params.id;
    if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)) return response.status(404).json({ error: 'not_found' });
    const fields = confirmationFields(request.body);
    if (!fields) return response.status(400).json({ error: 'invalid' });
    try {
      const file = await store.confirm(id, response.locals.artistId as number, fields.title, fields.altText);
      return file ? response.json({ file: publicFile(file) }) : response.status(404).json({ error: 'not_found' });
    } catch { return response.status(500).json({ error: 'server_error' }); }
  });
  router.delete('/uploads/:id', guard, async (request, response) => {
    if (!store) return response.status(503).json({ error: 'storage_unavailable' });
    const id = request.params.id;
    if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)) return response.status(404).json({ error: 'not_found' });
    try {
      const deleted = await store.softDelete(id, response.locals.artistId as number);
      return deleted ? response.status(204).end() : response.status(404).json({ error: 'not_found' });
    } catch { return response.status(500).json({ error: 'server_error' }); }
  });
  return router;
}

export function createFileRoutes(store: FileStore | undefined, storage: FileStorage | undefined, secret = process.env.CLERK_SECRET_KEY) {
  const router = Router();
  router.get('/files/:id', async (request, response) => {
    const id = request.params.id;
    const notFound = () => response.status(404).json({ error: 'not_found' });
    if (!/^[a-f0-9]{32}$/.test(id ?? '') || !store || !storage) return notFound();
    try {
      const found = await store.findForServing(id!);
      if (!found) return notFound();
      const tokenAllowed = checkFileToken(id!, typeof request.query.access === 'string' ? request.query.access : undefined, secret);
      if (!found.isPublic && !tokenAllowed) return notFound();
      const etag = `"${id}-${found.file.revision ?? 1}"`;
      response.set({ 'Content-Type': found.file.contentType, 'Content-Length': String(found.file.sizeBytes), 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Access-Control-Allow-Origin': '*', ETag: etag, 'Cache-Control': found.isPublic ? 'no-cache' : 'private, no-store' });
      if (request.get('If-None-Match') === etag) return response.status(304).end();
      const stream = await storage.read(found.file.objectName);
      stream.on('error', () => { if (!response.headersSent) response.status(404).json({ error: 'not_found' }); else response.destroy(); });
      response.on('close', () => stream.destroy());
      return stream.pipe(response);
    } catch { return notFound(); }
  });
  return router;
}
