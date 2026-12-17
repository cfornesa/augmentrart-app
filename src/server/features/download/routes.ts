import { Router } from 'express';
import { instrumentBinding } from '../../../core/instrumentSignals.js';
import { portableAssets } from '../../instrumentAssets.js';
import { readFile } from 'node:fs/promises';
import type { Readable } from 'node:stream';
import { readSetting } from '../../../core/pieceRegistry.js';
import { pieceKind } from '../../../core/pieceKind.js';
import { buildPieceDownload, inlinePieceMedia, referencedFileIds, usesModelScript, type InlineFile, type PieceView } from '../../../core/pieceDownload.js';
import type { EditorStore } from '../../db/editorStore.js';
import type { FileStore } from '../../db/fileStore.js';
import type { OwnerLookup } from '../../db/ownerLookup.js';
import type { FileStorage } from '../../storage/fileStorage.js';
import { requireArtist } from '../../requireArtist.js';

export type DownloadReaders = { readUserId(request: unknown): Promise<string | null> | string | null; lookup: OwnerLookup; configured: boolean };
export type DownloadDependencies = { pieces: EditorStore; files?: FileStore; storage?: FileStorage; modelScriptPath: string };

async function toBase64(stream: Readable): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString('base64');
}

export function createDownloadRoutes({ pieces, files, storage, modelScriptPath }: DownloadDependencies, readers: DownloadReaders): Router {
  const router = Router();
  router.get('/download/pieces/:slug', async (request, response) => {
    try {
      const owner = await requireArtist(request, readers);
      if (!('artistId' in owner)) return response.status(owner.status).json({ error: owner.error });
      const view = await pieces.read(owner.artistId, request.params.slug!);
      if (!view) return response.status(404).json({ error: 'not_found' });

      if (view.piece.status !== 'active' || readSetting(view.version.htmlCode, 'download') !== 'on')
        return response.status(403).json({ error: 'download_disabled' });

      const source = request.query.view;
      if (source !== undefined && source !== 'regular' && source !== 'standalone' && source !== 'immersive')
        return response.status(400).json({ error: 'invalid_view' });
      const form: PieceView = source === 'immersive' ? (pieceKind(view.version) === '3d' ? 'world' : 'gallery')
        : source === 'standalone' ? 'standalone' : 'regular';
      const optIn = request.query.instruments;
      if (optIn !== undefined && optIn !== 'on') return response.status(400).json({ error: 'invalid_instruments' });
      const binding = instrumentBinding(view.version.htmlCode, form === 'gallery' || form === 'world');
      if (optIn && !binding) return response.status(400).json({ error: 'no_instrument_binding' });
      const instrumentAssets = optIn ? await portableAssets() : undefined;
      const wanted = referencedFileIds(view.version);
      const media = new Map<string, InlineFile>();
      if (wanted.size) {
        if (!files || !storage) return response.status(503).json({ error: 'storage_unavailable' });
        // The list holds this artist's live files only, so no other file can be put inside.
        for (const file of await files.listLiveForArtist(owner.artistId)) {
          if (!wanted.has(file.id)) continue;
          try {
            media.set(file.id, { contentType: file.contentType, base64: await toBase64(await storage.read(file.objectName)) });
          } catch { return response.status(503).json({ error: 'storage_unavailable' }); }
        }
      }
      let modelScript: string | undefined;
      if (usesModelScript(view.version)) {
        try { modelScript = await readFile(modelScriptPath, 'utf8'); }
        catch { return response.status(503).json({ error: 'storage_unavailable' }); }
      }
      const protocol = request.get('x-forwarded-proto') === 'https' ? 'https' : request.protocol;
      const pieceUrl = `${protocol}://${request.get('host')}/piece/${encodeURIComponent(view.piece.slug)}`;
      const document = buildPieceDownload({ title: view.piece.title, version: inlinePieceMedia(view.version, media, modelScript),
        contentsCode: view.version, view: form, pieceUrl, instrumentAssets });

      response.attachment(`${view.piece.slug}.html`);
      response.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
      return response.send(document);
    } catch { return response.status(500).json({ error: 'server_error' }); }
  });
  return router;
}
