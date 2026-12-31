import { additionFileIds, validAdditions, type AdditionRecord } from '../../../core/pieceAdditions.js';
import { validPngSize } from '../../../core/photoDrawingSession.js';
import type { PostgresSurfaceStore } from '../../db/surfaceStore.js';
import type { PhotoDrawingStore } from '../../db/photoDrawingStore.js';
import type { PostgresAdditionsStore } from '../../db/additionsStore.js';
import { FILE_ID_BATCH_SIZE } from '../../../core/uploadRules.js';
import { Router, json, type Request } from 'express';
import { instrumentBinding, portableInstrumentSharedAsset } from '../../../core/instrumentSignals.js';
import { compressedZipPartSize, downloadBundle, parseDownloadFeatures, parseSelection, selectDownload, FULL_SELECTION, type SizedPiece, type DownloadFeature } from '../../../core/downloadBundle.js';
import { portableAssets, vision, model } from '../../instrumentAssets.js';
import { readFile } from 'node:fs/promises';
import type { Readable } from 'node:stream';
import { FILE_ADDRESS } from '../../../core/fileAccess.js';
import { readSetting } from '../../../core/pieceRegistry.js';
import { pieceKind } from '../../../core/pieceKind.js';
import { buildPieceDownload, inlinePieceMedia, referencedFileIds, usesModelScript, usesMediaScript, type InlineFile, type PieceView } from '../../../core/pieceDownload.js';
import type { EditorStore, EditorView } from '../../db/editorStore.js';
import type { DownloadStore } from '../../db/downloadStore.js';
import type { FileStore, ListedFile } from '../../db/fileStore.js';
import type { OwnerLookup } from '../../db/ownerLookup.js';
import type { FileStorage } from '../../storage/fileStorage.js';
import { requireArtist } from '../../requireArtist.js';
import { bundleZip, downloadExclusion } from './bundle.js';

export type DownloadReaders = { readUserId(request: unknown): Promise<string | null> | string | null; lookup: OwnerLookup; configured: boolean };
export type DownloadDependencies = { pieces: EditorStore; drawings?: PhotoDrawingStore; surfaces?: PostgresSurfaceStore; additionsHostPath?: string; additions?: PostgresAdditionsStore; downloads?: DownloadStore; files?: FileStore; storage?: FileStorage; modelScriptPath: string; mediaScriptPath?: string };

async function toBase64(stream: Readable): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString('base64');
}

export function downloadFileIds(view: EditorView, record?: AdditionRecord | null): Set<string> {
  return new Set([...additionFileIds(record), ...referencedFileIds(view.version), ...(view.version.mediaRefs ?? []).map(ref => ref.fileId)]);
}

// Fixed windows bound both a single client and total ZIP work in this app process.
export function visitorDownloadLimit(now: () => number = Date.now) {
  const clients = new Map<string, number>();
  let start = now(), total = 0;
  return (key: string) => {
    const time = now();
    if (time - start >= 60_000) { start = time; total = 0; clients.clear(); }
    const count = clients.get(key) ?? 0;
    if (count >= 12 || total >= 120) return false;
    clients.set(key, count + 1); total++;
    return true;
  };
}

export function createDownloadRoutes(deps: DownloadDependencies, readers: DownloadReaders): Router {
  const { pieces, downloads, files, storage, modelScriptPath, mediaScriptPath } = deps;
  const router = Router();
  const allowVisitor = visitorDownloadLimit();
  let fixedSizes: Promise<Pick<SizedPiece['regular'], 'engine' | 'trackingEngine' | 'loader' | 'wasm' | 'handModel'>> | undefined;
  function fixedZipSizes() {
    fixedSizes ??= (async () => {
      const [plain, tracking] = await Promise.all([portableAssets(false), portableAssets(true)]);
      const decoded = (value: string) => Buffer.from(value, 'base64');
      return {
        engine: compressedZipPartSize(plain.script), trackingEngine: compressedZipPartSize(tracking.script),
        loader: compressedZipPartSize(decoded(tracking.loader)) + compressedZipPartSize(tracking.loader),
        wasm: compressedZipPartSize(decoded(tracking.binary)) + compressedZipPartSize(tracking.binary),
        handModel: compressedZipPartSize(decoded(tracking.model)) + compressedZipPartSize(tracking.model),
      };
    })();
    const pending = fixedSizes;
    void pending.catch(() => { if (fixedSizes === pending) fixedSizes = undefined; });
    return pending;
  }
  async function wantedFiles(view: EditorView): Promise<Set<string>> {
    const record = (await deps.additions?.read(view.piece.slug))?.record;
    return downloadFileIds(view, record);
  }
  async function referencedFiles(artistId: number, ids: Set<string>): Promise<ListedFile[]> {
    if (!files || !ids.size) return [];
    const wanted = [...ids];
    const found: ListedFile[] = [];
    for (let i = 0; i < wanted.length; i += FILE_ID_BATCH_SIZE) {
      const page = await files.listLibrary(artistId, { ids: wanted.slice(i, i + FILE_ID_BATCH_SIZE) });
      found.push(...page.files);
    }
    return found;
  }
  async function mediaFor(view: EditorView, artistId: number, shared = false) {
    const wanted = await wantedFiles(view);
    const media = new Map<string, InlineFile>();
    if (wanted.size) {
      if (!files || !storage) throw new Error('storage_unavailable');
      for (const file of await referencedFiles(artistId, wanted)) {
        media.set(file.id, { contentType: file.contentType, base64: await toBase64(await storage.read(file.objectName)) });
      }
    }
    const modelScript = usesModelScript(view.version) ? (shared ? '' : await readFile(modelScriptPath, 'utf8')) : undefined;
    const mediaScript = usesMediaScript(view.version) && mediaScriptPath ? (shared ? '' : await readFile(mediaScriptPath, 'utf8')) : undefined;
    return inlinePieceMedia(view.version, media, modelScript, shared, mediaScript);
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

  async function singleParts(view: EditorView, artistId: number) {
    const ids = await wantedFiles(view);
    const records = await referencedFiles(artistId, ids);
    if (records.length && !storage) throw new Error('storage_unavailable');
    const sizes = await fixedZipSizes();
    const scriptZipBytes = async (path: string) => {
      const script = await readFile(path);
      return compressedZipPartSize(script) + compressedZipPartSize(script.toString('base64'));
    };
    const modelBytes = usesModelScript(view.version) ? await scriptZipBytes(modelScriptPath) : 0;
    const helperBytes = usesMediaScript(view.version) && mediaScriptPath ? await scriptZipBytes(mediaScriptPath) : 0;
    const code = [view.version.htmlCode, view.version.cssCode, view.version.generatedCode]
      .reduce((sum, text) => sum + compressedZipPartSize(text), 0);
    const empty = { htmlCode: '', cssCode: '', generatedCode: '' };
    const surface = (await deps.surfaces?.read(view.piece.slug))?.surface;
    const chrome = (form: PieceView) => compressedZipPartSize(buildPieceDownload({
      title: view.piece.title, version: empty, view: form, pieceUrl: '', singleZip: true, surface
    }));
    let media = 0;
    for (const file of records) {
      const chunks: Buffer[] = [];
      for await (const chunk of await storage!.read(file.objectName)) chunks.push(chunk as Buffer);
      const bytes = Buffer.concat(chunks);
      const base64 = bytes.toString('base64');
      media += compressedZipPartSize(bytes) + compressedZipPartSize(base64);
    }
    const parts = { ...sizes, code, media,
      model: modelBytes + helperBytes, chrome: chrome('regular') };
    const immersiveParts = { ...parts, chrome: chrome(pieceKind(view.version) === '3d' ? 'world' : 'gallery') };
    const sized: SizedPiece = { regular: parts, immersive: immersiveParts,
      regularBinding: instrumentBinding(view.version.htmlCode),
      immersiveBinding: instrumentBinding(view.version.htmlCode, true) };
    return { records, sized };
  }

  router.get('/download/pieces/:slug/estimate', async (request, response) => {
    try {
      const owner = await requireArtist(request, readers);
      if (!('artistId' in owner)) return response.status(owner.status).json({ error: owner.error });
      const view = await pieces.read(owner.artistId, request.params.slug!);
      if (!view) return response.status(404).json({ error: 'not_found' });
      if (view.piece.status !== 'active' || readSetting(view.version.htmlCode, 'download') !== 'on')
        return response.status(403).json({ error: 'download_disabled' });
      const { sized } = await singleParts(view, owner.artistId);
      return response.set('Cache-Control', 'private, no-store').json(sized);
    } catch { return response.status(503).json({ error: 'storage_unavailable' }); }
  });

  async function sendPiece(request: Request, response: import('express').Response, visitor: boolean) {
    try {
      const slug = request.params.slug;
      if (typeof slug !== 'string') return response.status(400).json({ error: 'invalid_slug' });
      let artistId: number;
      let view: EditorView | null;
      if (visitor) {
        const publicView = await pieces.readPublicDownload?.(slug);
        if (!publicView) return response.status(404).json({ error: 'not_found' });
        ({ artistId, view } = publicView);
        if (view.piece.status !== 'active' || readSetting(view.version.htmlCode, 'visitor-download') !== 'on')
          return response.status(403).json({ error: 'download_disabled' });
      } else {
        const owner = await requireArtist(request, readers);
        if (!('artistId' in owner)) return response.status(owner.status).json({ error: owner.error });
        artistId = owner.artistId;
        view = await pieces.read(artistId, slug);
        if (!view) return response.status(404).json({ error: 'not_found' });
        if (view.piece.status !== 'active' || readSetting(view.version.htmlCode, 'download') !== 'on')
          return response.status(403).json({ error: 'download_disabled' });
      }
      const local = visitor ? request.body ?? {} : {};
      if ((local.record != null && !validAdditions(local.record)) ||
          (local.drawing != null && ((readSetting(view.version.htmlCode, 'piece-type') !== 'photo' && pieceKind(view.version) !== '2d') || !validPngSize(local.drawing))))
        return response.status(400).json({ error: 'invalid_viewer_state' });
      const record: AdditionRecord | null = local.record ?? (await deps.additions?.read(view.piece.slug))?.record ?? null;
      const savedDrawing = readSetting(view.version.htmlCode, 'piece-type') === 'photo'
        ? await deps.drawings?.read(view.piece.slug, null) : null;
      const drawing = local.drawing ? Buffer.from(local.drawing, 'base64') : savedDrawing?.png;
      const background = visitor ? local.background ?? savedDrawing?.background : savedDrawing?.background;
      const query = visitor ? request.body?.options ?? {} : request.query;
      const source = query.view;
      if (source !== undefined && source !== 'regular' && source !== 'standalone' && source !== 'immersive')
        return response.status(400).json({ error: 'invalid_view' });
      const form: PieceView = source === 'immersive' ? (pieceKind(view.version) === '3d' ? 'world' : 'gallery')
        : source === 'standalone' ? 'standalone' : 'regular';
      const optIn = query.instruments;
      if (optIn !== undefined && optIn !== 'on') return response.status(400).json({ error: 'invalid_instruments' });
      const binding = instrumentBinding(view.version.htmlCode, form === 'gallery' || form === 'world');
      if (optIn && !binding) return response.status(400).json({ error: 'no_instrument_binding' });
      const choice = features(request, Boolean(optIn));
      if (!choice || (optIn && query.features !== undefined)) return response.status(400).json({ error: 'invalid_features' });
      const selection = query.selection === undefined
        ? { ...FULL_SELECTION, keyboard: choice.includes('instruments'), voices: choice.includes('instruments'),
          camera: choice.includes('camera'), theremin: choice.includes('camera') && choice.includes('hand movements') }
        : parseSelection(query.selection);
      if (!selection || (query.selection !== undefined && (optIn !== undefined || query.features !== undefined)))
        return response.status(400).json({ error: 'invalid_selection' });
      const selected = selectDownload(selection, binding);
      const entries = new Map<string, string | Uint8Array>();
      const serverIds = await wantedFiles(view);
      const ids = downloadFileIds(view, record);
      if (ids.size && (!files || !storage)) throw new Error('storage_unavailable');
      const paths = new Map<string, string>();
      const extensions: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'model/gltf-binary': 'glb',
        'model/gltf+json': 'gltf', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/ogg': 'ogg' };
      if (ids.size) for (const file of await referencedFiles(artistId, new Set([...ids].filter(id => serverIds.has(id))))) {
        const name = 'assets/media/' + file.id + '.' + (extensions[file.contentType] ?? 'bin');
        const bytes: Buffer[] = [];
        for await (const chunk of await storage!.read(file.objectName)) bytes.push(chunk as Buffer);
        entries.set(name, Buffer.concat(bytes)); paths.set(file.id, name);
      }
      // Local additions may reference files from the visitor's own library. Cached
      // bytes are supplied by that browser and are never read from another artist's storage.
      const missing = [...ids].filter(id => !paths.has(id));
      const supplied = visitor && local.assets && typeof local.assets === 'object' ? local.assets as Record<string, unknown> : {};
      const types: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp',
        'model/gltf-binary': 'glb', 'model/gltf+json': 'gltf' };
      for (const id of missing) {
        if (!visitor) continue;
        const value = supplied[id];
        const match = typeof value === 'string' ? /^data:([^;,]+);base64,([A-Za-z0-9+/]*={0,2})$/.exec(value) : null;
        if (!match || !types[match[1]!]) return response.status(400).json({ error: 'missing_media' });
        const name = 'assets/media/' + id + '.' + types[match[1]!]!;
        entries.set(name, Buffer.from(match[2]!, 'base64')); paths.set(id, name);
      }
      if (record) {
        entries.set('additions.json', JSON.stringify(record, null, 2));
        if (deps.additionsHostPath) entries.set('assets/additions-host.js', await readFile(deps.additionsHostPath));
      }
      if (drawing?.length) entries.set('assets/drawing.png', drawing);
      const rewrite = (text: string) => text.replace(FILE_ADDRESS, (address, id: string) => paths.get(id) ?? address);
      const version = { ...view.version, htmlCode: rewrite(view.version.htmlCode),
        cssCode: rewrite(view.version.cssCode), generatedCode: rewrite(view.version.generatedCode) };
      if (background && /^#[0-9a-f]{6}$/i.test(background.colour) &&
          Number.isFinite(background.opacity) && background.opacity >= 0 && background.opacity <= 100) {
        const rgb = background.colour.slice(1).match(/../g)!.map((v: string) => parseInt(v, 16)).join(',');
        version.cssCode += `\nbody{background:rgba(${rgb},${background.opacity / 100})}`;
      }
      const codeDrawing = Boolean(local.drawing && readSetting(view.version.htmlCode, 'piece-type') !== 'photo' && pieceKind(view.version) === '2d');
      if (drawing?.length && codeDrawing) {
        const wash = background && /^#[0-9a-f]{6}$/i.test(background.colour) && Number.isFinite(background.opacity) && background.opacity >= 0 && background.opacity <= 100
          ? '<div style="position:fixed;inset:0;background:' + background.colour + ';opacity:' + background.opacity / 100 + ';pointer-events:none;z-index:2147483646"></div>' : '';
        version.htmlCode += wash + '<img alt="" src="assets/drawing.png" style="position:fixed;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;z-index:2147483647">';
      } else if (drawing?.length) {
        version.htmlCode = version.htmlCode.replace(/(<img\b[^>]*\bid="photo-piece"[^>]*>)/i,
          '$1<img alt="" src="assets/drawing.png" style="position:fixed;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none">');
      }
      if (usesModelScript(view.version)) {
        entries.set('assets/model-viewer.js', await readFile(modelScriptPath));
        version.htmlCode = version.htmlCode.replace(/\/vendor\/model-viewer\.min\.js/g, 'assets/model-viewer.js');
      }
      if (usesMediaScript(view.version) && mediaScriptPath) {
        entries.set('assets/media-helper.js', await readFile(mediaScriptPath));
        version.htmlCode = version.htmlCode.replace(/\/vendor\/media-helper\.js/g, 'assets/media-helper.js');
      }
      const assets = selected.engine ? await portableAssets(selected.tracking) : undefined;
      if (assets) {
        entries.set('assets/instruments.js', assets.script);
        if (selected.tracking) {
          entries.set('assets/vision_wasm_internal.js', await readFile(vision + 'vision_wasm_internal.js'));
          entries.set('assets/vision_wasm_internal.wasm', await readFile(vision + 'vision_wasm_internal.wasm'));
          const { readFile: read } = await import('node:fs/promises');
          entries.set('assets/hand_landmarker.task', await read(model));
        }
      }
      // Local file pages cannot fetch sibling files into an opaque sandbox. Keep a
      // separate browser fallback for file://; HTTP exports read the actual files.
      const portableFiles: Record<string, string> = Object.create(null);
      for (const [name, content] of entries) {
        if (!name.startsWith('assets/') || typeof content === 'string') continue;
        portableFiles[name] = Buffer.from(content).toString('base64');
      }
      const trackingData = { loader: assets?.loader ?? '', binary: assets?.binary ?? '', model: assets?.model ?? '' };
      entries.set('assets/portable-data.js', 'var AugmentrFileData=' +
        JSON.stringify(portableFiles) + ';var AugmentrPortableData=' + JSON.stringify(trackingData) + ';');
      const url = pieceUrl(request, view.piece.slug);
      const included: DownloadFeature[] = [];
      if (selection.keyboard || selection.theremin || selection.voices) included.push('instruments');
      if (selection.camera) included.push('camera');
      if (selection.theremin) included.push('hand movements');
      const document = buildPieceDownload({ title: view.piece.title, version, contentsCode: view.version, view: form,
        additions: record, surface: codeDrawing ? null : (await deps.surfaces?.read(view.piece.slug))?.surface, additionsAccess: Object.fromEntries([...paths].map(([id, path]) => [id, path])),
        pieceUrl: url.includes('i.replit.com') ? '#' : url, instrumentAssets: assets, binding: selected.binding,
        shared: true, features: included, singleZip: true, portableFiles: [...paths.values(), ...(record && deps.additionsHostPath ? ['assets/additions-host.js'] : []), ...(drawing?.length ? ['assets/drawing.png'] : []), ...(usesModelScript(view.version) ? ['assets/model-viewer.js'] : []), ...(usesMediaScript(view.version) && mediaScriptPath ? ['assets/media-helper.js'] : [])] });
      entries.set(view.piece.slug + '.html', document.replace('/vendor/additions-host.js', 'assets/additions-host.js'));
      const omitted = Object.entries(selection).filter(([, on]) => !on).map(([key]) => key).join(', ') || 'None';
      const zip = bundleZip(entries, [], 'Piece: ' + view.piece.title.replace(/[\r\n]/g, ' ') + '\nExcluded selections: ' + omitted + '\nFor editing, serve the extracted folder over local HTTP to read the current media files. Local file browsing uses portable-data.js as a fallback.');
      response.attachment(view.piece.slug + '.zip');
      response.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
      return response.type('application/zip').send(zip);
    } catch { return response.status(503).json({ error: 'storage_unavailable' }); }
  }
  router.get('/download/pieces/:slug', (req, res) => sendPiece(req, res, false));
  router.post('/download/visitor/:slug', (req, res, next) => {
    if (!allowVisitor(req.ip ?? 'unknown')) return res.set('Retry-After', '60').status(429).json({ error: 'rate_limited' });
    next();
  }, json({ limit: '64mb' }), (req, res) => sendPiece(req, res, true));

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
      let sharedMedia = false;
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
        if (usesMediaScript(view.version)) sharedMedia = true;
        const document = buildPieceDownload({ title: view.piece.title, version: await mediaFor(view, owner.artistId, true),
          contentsCode: view.version, view: pieceKind(view.version) === '3d' ? 'world' : 'gallery', pieceUrl: pieceUrl(request, view.piece.slug),
          surface: (await deps.surfaces?.read(view.piece.slug))?.surface, instrumentAssets: bundle.engine ? assets : undefined, binding: bundle.binding, shared: true, features: choice });
        entries.set(`pieces/${view.piece.slug}.html`, document);
      }
      if (assets) entries.set('assets/instruments.js', assets.script);
      if (sharedMedia && mediaScriptPath) entries.set('assets/media-helper.js', await readFile(mediaScriptPath, 'utf8'));
      if (sharedModel) entries.set('assets/model-viewer.js', await readFile(modelScriptPath, 'utf8'));
      const zip = bundleZip(entries, omitted);
      response.attachment(`${request.params.kind}.zip`);
      response.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
      return response.type('application/zip').send(zip);
    } catch { return response.status(503).json({ error: 'storage_unavailable' }); }
  });
  return router;
}
