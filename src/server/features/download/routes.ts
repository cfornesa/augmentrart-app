import { Router, type Request } from 'express';
import { instrumentBinding, portableInstrumentSharedAsset } from '../../../core/instrumentSignals.js';
import { downloadBundle, parseDownloadFeatures } from '../../../core/downloadBundle.js';
import { portableAssets } from '../../instrumentAssets.js';
import { readFile } from 'node:fs/promises';
import type { Readable } from 'node:stream';
import { readSetting } from '../../../core/pieceRegistry.js';
import { pieceKind } from '../../../core/pieceKind.js';
import { buildPieceDownload, inlinePieceMedia, referencedFileIds, usesModelScript, type InlineFile, type PieceView } from '../../../core/pieceDownload.js';
import type { EditorStore, EditorView } from '../../db/editorStore.js';
import type { DownloadStore } from '../../db/downloadStore.js';
import type { FileStore } from '../../db/fileStore.js';
import type { OwnerLookup } from '../../db/ownerLookup.js';
import type { FileStorage } from '../../storage/fileStorage.js';
import { requireArtist } from '../../requireArtist.js';
import { bundleZip, downloadExclusion } from './bundle.js';

export type DownloadReaders = { readUserId(request: unknown): Promise<string | null> | string | null; lookup: OwnerLookup; configured: boolean };
export type DownloadDependencies = { pieces: EditorStore; downloads?: DownloadStore; files?: FileStore; storage?: FileStorage; modelScriptPath: string };

async function toBase64(stream: Readable): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString('base64');
}

export function createDownloadRoutes(deps: DownloadDependencies, readers: DownloadReaders): Router {
  const { pieces, downloads, files, storage, modelScriptPath } = deps;
  const router = Router();
  async function mediaFor(view: EditorView, artistId: number, shared = false) {
    const wanted = referencedFileIds(view.version);
    const media = new Map<string, InlineFile>();
    if (wanted.size) {
      if (!files || !storage) throw new Error('storage_unavailable');
      for (const file of await files.listLiveForArtist(artistId)) {
        if (wanted.has(file.id)) media.set(file.id, { contentType: file.contentType, base64: await toBase64(await storage.read(file.objectName)) });
      }
    }
    const modelScript = usesModelScript(view.version) ? (shared ? '' : await readFile(modelScriptPath, 'utf8')) : undefined;
    return inlinePieceMedia(view.version, media, modelScript, shared);
  }
  function pieceUrl(request: Request, slug: string) {
    const protocol = request.get('x-forwarded-proto') === 'https' ? 'https' : request.protocol;
    return `${protocol}://${request.get('host')}/piece/${encodeURIComponent(slug)}`;
  }
  function features(request: Request, legacy = false) {
    const value = request.query.features;
    if (value !== undefined) return parseDownloadFeatures(value);
    return legacy ? ['instruments', 'camera', 'hand movements'] as const : [];
  }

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
      const settings = instrumentBinding(view.version.htmlCode, form === 'gallery' || form === 'world');
      if (optIn && !settings) return response.status(400).json({ error: 'no_instrument_binding' });
      const choice = features(request, Boolean(optIn));
      if (!choice || (optIn && request.query.features !== undefined)) return response.status(400).json({ error: 'invalid_features' });
      const bundle = downloadBundle(choice, settings);
      const assets = bundle.engine ? await portableAssets(bundle.hand) : undefined;
      const document = buildPieceDownload({ title: view.piece.title, version: await mediaFor(view, owner.artistId),
        contentsCode: view.version, view: form, pieceUrl: pieceUrl(request, view.piece.slug), instrumentAssets: assets, binding: bundle.binding, features: request.query.features !== undefined ? choice : undefined });
      response.attachment(`${view.piece.slug}.html`);
      response.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
      return response.type('application/octet-stream').send(Buffer.from(document, 'utf8'));
    } catch { return response.status(503).json({ error: 'storage_unavailable' }); }
  });

  router.get('/download/:kind.zip', async (request, response) => {
    if (request.params.kind !== 'wall' && request.params.kind !== 'collection') return response.status(404).json({ error: 'not_found' });
    try {
      const owner = await requireArtist(request, readers);
      if (!('artistId' in owner)) return response.status(owner.status).json({ error: owner.error });
      const choice = features(request, request.query.features === undefined);
      if (!choice || request.query.instruments !== undefined) return response.status(400).json({ error: 'invalid_features' });
      if (!downloads) return response.status(503).json({ error: 'download_unavailable' });
      const entries = new Map<string, string>();
      const omitted: { title: string; reason: string }[] = [];
      let assets: Awaited<ReturnType<typeof portableAssets>> | undefined;
      let sharedModel = false;
      for (const candidate of await downloads.listCandidates(owner.artistId, request.params.kind === 'collection')) {
        if (candidate.deleted) { omitted.push({ title: candidate.title, reason: 'Deleted' }); continue; }
        // A collection may show other artists' public work. Only the owner can download it.
        if (candidate.artistId !== owner.artistId) { omitted.push({ title: candidate.title, reason: 'Owner permission required' }); continue; }
        const view = candidate.status === 'active' ? await pieces.read(owner.artistId, candidate.slug) : null;
        const reason = downloadExclusion(candidate, view);
        if (reason || !view) { omitted.push({ title: candidate.title, reason: reason ?? 'Not published' }); continue; }
        const bundle = downloadBundle(choice, instrumentBinding(view.version.htmlCode, true));
        if (bundle.engine) {
          // All pieces use the same asset file. Tracking is included only when at least one needs it.
          if (!assets || (bundle.hand && !assets.model)) assets = await portableAssets(bundle.hand);
        }
        if (usesModelScript(view.version)) sharedModel = true;
        const document = buildPieceDownload({ title: view.piece.title, version: await mediaFor(view, owner.artistId, true),
          contentsCode: view.version, view: pieceKind(view.version) === '3d' ? 'world' : 'gallery', pieceUrl: pieceUrl(request, view.piece.slug),
          instrumentAssets: bundle.engine ? assets : undefined, binding: bundle.binding, shared: true, features: choice });
        entries.set(`pieces/${view.piece.slug}.html`, document);
      }
      if (assets) entries.set('assets/instruments.js', portableInstrumentSharedAsset(assets));
      if (sharedModel) entries.set('assets/model-viewer.js', await readFile(modelScriptPath, 'utf8'));
      const zip = bundleZip(entries, omitted);
      response.attachment(`${request.params.kind}.zip`);
      response.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
      return response.type('application/zip').send(zip);
    } catch { return response.status(503).json({ error: 'storage_unavailable' }); }
  });
  return router;
}
