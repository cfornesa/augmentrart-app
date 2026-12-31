import { ForkStore } from './db/forkStore.js';
import { createForkRoutes } from './features/fork/routes.js';
import { PostgresSurfaceStore } from './db/surfaceStore.js';
import { createSurfaceRoutes } from './features/surface/routes.js';
import { PostgresAdditionsStore } from './db/additionsStore.js';
import { createAdditionsRoutes } from './features/additions/routes.js';
import { createDrawingRoutes } from './features/photo/drawingRoutes.js';
import { PostgresPhotoDrawingStore } from './db/photoDrawingStore.js';
import { PostgresEditorStore } from './db/editorStore.js';
import { createPhotoRoutes } from './features/photo/routes.js';
import { createInstrumentRoutes } from './features/instruments/routes.js';
import { createThumbnailRoutes } from './features/thumbnails/routes.js';
import type { PostgresThumbnailStore } from './db/thumbnailStore.js';
import type { ArtistReaders } from './requireArtist.js';
import express from 'express';
import { createFeedRoutes } from './features/feed/routes.js';
import type { FeedStore } from './db/feedStore.js';
import { createReactionRoutes } from './features/reactions/routes.js';
import type { ReactionStore } from './db/reactionStore.js';
import { createPostRoutes } from './features/posts/routes.js';
import type { PostStore } from './db/postStore.js';
import { clerkMiddleware } from '@clerk/express';
import { fileURLToPath } from 'node:url';
import { createRoutes } from './routes.js';
import { createIdentityRoutes, type IdentityReaders } from './features/identity/routes.js';
import type { IdentityStore } from './db/identityStore.js';
import type { Store } from './db/store.js';
import type { OwnerLookup } from './db/ownerLookup.js';
import type { WorkspaceStore } from './db/workspaceStore.js';
import { createWorkspaceRoutes } from './features/workspace/routes.js';
import type { EditorStore } from './db/editorStore.js';
import { createEditorRoutes } from './features/editor/routes.js';
import type { PublishingStore } from './db/publishingStore.js';
import { createPublishingRoutes } from './features/publishing/routes.js';
import type { AdminStore } from './db/adminStore.js';
import { createAdminRoutes } from './features/admin/routes.js';
import type { SkyThemeStore } from './db/skyThemeStore.js';
import { createSkyRoutes } from './features/sky/routes.js';
import type { DirectoryStore } from './db/directoryStore.js';
import { createDirectoryRoutes } from './features/directory/routes.js';
import { createFileRoutes, createUploadRoutes } from './features/uploads/routes.js';
import type { FileStore } from './db/fileStore.js';
import type { FileStorage } from './storage/fileStorage.js';
import { createAiRoutes, type AiRouteDependencies } from './features/ai/routes.js';
import type { DownloadStore } from './db/downloadStore.js';
import { createDownloadRoutes } from './features/download/routes.js';

const webDirectory = fileURLToPath(new URL('../../dist/web/', import.meta.url));
const indexFile = fileURLToPath(new URL('../../dist/web/index.html', import.meta.url));
const mediaVendorDirectory = fileURLToPath(new URL('../../dist/vendor/', import.meta.url));
const vendorDirectory = fileURLToPath(new URL('../../node_modules/@google/model-viewer/dist/', import.meta.url));

export function createApp(
  store: Store,
  identity?: { store: IdentityStore; readers: IdentityReaders; publishableKey?: string; configured?: boolean },
  workspace?: { store: WorkspaceStore; lookup: OwnerLookup },
  editor?: { store: EditorStore; lookup: OwnerLookup },
  publishing?: { store: PublishingStore; lookup: OwnerLookup },
  admin?: { store: AdminStore; adminUserId?: string; sky?: SkyThemeStore },
  directory?: DirectoryStore,
  uploads?: { store?: FileStore; storage?: FileStorage; lookup: OwnerLookup },
  ai?: Omit<AiRouteDependencies, 'readers'>,
  posts?: { store: PostStore; lookup: OwnerLookup },
  reactions?: { store: ReactionStore; lookup: OwnerLookup },
  feed?: FeedStore,
  thumbnails?: PostgresThumbnailStore,
  downloads?: DownloadStore,
) {
  const app = express();
  const readerCache = new Map<OwnerLookup, ArtistReaders>();
  const readersFor = (lookup: OwnerLookup): ArtistReaders => {
    let readers = readerCache.get(lookup);
    if (!readers) {
      readers = { readUserId: identity?.readers.readUserId ?? (() => null), lookup,
        configured: Boolean(identity?.configured && identity.publishableKey) };
      readerCache.set(lookup, readers);
    }
    return readers;
  };
  app.disable('x-powered-by');
  app.use((_request, response, next) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use(createInstrumentRoutes());
  // The 3D element's classic build: pieces load it from this app, never from a CDN.
  app.get('/vendor/model-viewer.min.js', (_request, response) => {
    response.set('Cache-Control', 'public, max-age=0, must-revalidate');
    response.sendFile('model-viewer-umd.min.js', { root: vendorDirectory });
  });
  // Decoder files are shipped with the pinned Three.js dependency.
  const decoderDirectory = fileURLToPath(new URL('../../node_modules/three/examples/jsm/libs/', import.meta.url));
  app.get('/vendor/three-decoders/:group/:file', (request, response) => {
    const allowed: Record<string, string[]> = { draco: ['draco_wasm_wrapper.js','draco_decoder.wasm','draco_decoder.js'],
      basis: ['basis_transcoder.js','basis_transcoder.wasm'] };
    const { group, file } = request.params;
    if (!group || !file || !allowed[group]?.includes(file)) { response.sendStatus(404); return; }
    response.set('Access-Control-Allow-Origin','*');
    response.sendFile(group + '/' + file, { root: decoderDirectory });
  });
  app.get('/vendor/additions-host.js', (_request, response) => {
    response.set('Cache-Control', 'public, max-age=0, must-revalidate');
    response.sendFile('additions-host.js', { root: mediaVendorDirectory });
  });
  app.get('/vendor/media-helper.js', (_request, response) => {
    response.set('Cache-Control', 'public, max-age=0, must-revalidate');
    response.sendFile('media-helper.js', { root: mediaVendorDirectory });
  });
  if (uploads) app.use(createFileRoutes(uploads.store, uploads.storage));
  if (identity?.configured && identity.publishableKey) {
    const authenticate = clerkMiddleware({ publishableKey: identity.publishableKey });
    app.use((request, response, next) => {
      if (/^\/api\/(?:me|workspace|editor|publishing|writing|admin|uploads|ai|download|thumbnails|photo)(?:\/|$)/.test(request.path)
          || /^\/api\/pieces\/[^/]+\/(?:additions|fork|surface)\/?$/.test(request.path)
          || /^\/api\/(?:pieces|posts)\/[^/]+\/love\/?$/.test(request.path)) {
        return authenticate(request, response, next);
      }
      next();
    });
  }
  if (thumbnails && uploads?.storage) app.use('/api', createThumbnailRoutes(thumbnails, uploads.storage, readersFor(uploads.lookup), admin?.adminUserId));
  if (uploads) app.use('/api', createUploadRoutes(uploads.store, uploads.storage, readersFor(uploads.lookup), undefined, store));
  if (editor?.store instanceof PostgresEditorStore) {
    app.post('/api/photo/pieces/:slug/drawing', express.json({ limit: '7mb' }));
    app.use('/api', createDrawingRoutes(new PostgresPhotoDrawingStore(editor.store.pool), readersFor(editor.lookup)));
  }
  app.use('/api/ai', express.json({ limit: '3mb' }));
  app.use('/api/pieces/:slug/surface', express.json({ limit: '7mb' }));
  app.use('/api/pieces/:slug/additions', express.json({ limit: '4mb' }));
  app.use('/api/pieces/:slug/fork', express.json({ limit: '7mb' }));
  const ordinaryJson = express.json({ limit: '1mb' });
  app.use((req, res, next) => req.path.startsWith('/api/download/visitor/') ? next() : ordinaryJson(req, res, next));
  if (ai) app.use('/api', createAiRoutes({
    ...ai,
    editorStore: editor?.store ?? ai.editorStore,
    readers: readersFor(workspace?.lookup ?? { async findArtistByClerkUserId() { return null; } }),
  }));
  const additions = editor?.store instanceof PostgresEditorStore ? new PostgresAdditionsStore(editor.store.pool) : undefined;
  if (additions && editor) app.use('/api', createAdditionsRoutes(additions, readersFor(editor.lookup), uploads?.storage));
  const surfaces = editor?.store instanceof PostgresEditorStore ? new PostgresSurfaceStore(editor.store.pool) : undefined;
  if (surfaces && editor) app.use('/api', createSurfaceRoutes(surfaces, readersFor(editor.lookup), uploads?.storage));
  app.use('/api', createRoutes(store, additions, surfaces));
  if (directory) app.use('/api', createDirectoryRoutes(directory));
  if (feed) app.use('/api', createFeedRoutes(feed));
  if (identity) {
    const configured = Boolean(identity.configured && identity.publishableKey);
    const identityRoutes = createIdentityRoutes(identity.store, identity.readers, configured);
    app.use('/api', identityRoutes);
  } else {
    app.get('/api/me', (_request, response) => response.status(503).json({ error: 'auth_not_configured' }));
    app.patch('/api/me', (_request, response) => response.status(503).json({ error: 'auth_not_configured' }));
  }
  if (workspace && uploads?.store) app.use('/api', createPhotoRoutes({ files: uploads.store, workspace: workspace.store, editor: editor?.store }, readersFor(workspace.lookup)));
  if (workspace) {
    app.use('/api', createWorkspaceRoutes(workspace.store, readersFor(workspace.lookup)));
  }
  if (editor?.store instanceof PostgresEditorStore && uploads?.storage) {
    app.use('/api', createForkRoutes(new ForkStore(editor.store.pool, uploads.storage), readersFor(editor.lookup)));
  }
  if (editor) {
    app.use('/api', createEditorRoutes(editor.store, readersFor(editor.lookup)));
  }
  if (editor) {
    app.use('/api', createDownloadRoutes({
      pieces: editor.store, additions, surfaces, drawings: editor.store instanceof PostgresEditorStore ? new PostgresPhotoDrawingStore(editor.store.pool) : undefined, additionsHostPath: `${mediaVendorDirectory}additions-host.js`, downloads, files: uploads?.store, storage: uploads?.storage,
      modelScriptPath: `${vendorDirectory}model-viewer-umd.min.js`, mediaScriptPath: `${mediaVendorDirectory}media-helper.js`,
    }, readersFor(editor.lookup)));
  }
  if (publishing) {
    app.use('/api', createPublishingRoutes(publishing.store, readersFor(publishing.lookup)));
  }
  if (posts) app.use('/api', createPostRoutes(posts.store, readersFor(posts.lookup)));
  if (reactions) app.use('/api', createReactionRoutes(reactions.store, readersFor(reactions.lookup)));
  // Before the admin router: its catch-all 404 would answer these paths first.
  if (admin?.sky) {
    app.use('/api', createSkyRoutes(admin.sky, {
      readUserId: identity?.readers.readUserId ?? (() => null),
      adminUserId: admin.adminUserId,
    }));
  }
  if (admin) {
    app.use('/api', createAdminRoutes(admin.store, {
      readUserId: identity?.readers.readUserId ?? (() => null),
      adminUserId: admin.adminUserId,
    }));
  }
  app.use(express.static(webDirectory));
  app.get(/^\/(?!api(?:\/|$)).*/, (_request, response) => {
    response.sendFile(indexFile);
  });
  app.use((error: unknown, request: express.Request, response: express.Response, next: express.NextFunction) => {
    if (/^\/api(?:\/|$)/.test(request.path) && error && typeof error === 'object' && 'type' in error && error.type === 'entity.parse.failed') {
      return response.status(400).json({ error: 'invalid_json' });
    }
    if (error && typeof error === 'object' && 'type' in error && error.type === 'entity.too.large') {
      return response.status(413).json({ error: 'too_large' });
    }
    if (response.headersSent) return next(error);
    return response.status(500).json({ error: 'server_error' });
  });
  return app;
}
