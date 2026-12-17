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
import type { DirectoryStore } from './db/directoryStore.js';
import { createDirectoryRoutes } from './features/directory/routes.js';
import { createFileRoutes, createUploadRoutes } from './features/uploads/routes.js';
import type { FileStore } from './db/fileStore.js';
import type { FileStorage } from './storage/fileStorage.js';
import { createAiRoutes, type AiRouteDependencies } from './features/ai/routes.js';
import { createDownloadRoutes } from './features/download/routes.js';

const webDirectory = fileURLToPath(new URL('../../dist/web/', import.meta.url));
const indexFile = fileURLToPath(new URL('../../dist/web/index.html', import.meta.url));
const vendorDirectory = fileURLToPath(new URL('../../node_modules/@google/model-viewer/dist/', import.meta.url));

export function createApp(
  store: Store,
  identity?: { store: IdentityStore; readers: IdentityReaders; publishableKey?: string; configured?: boolean },
  workspace?: { store: WorkspaceStore; lookup: OwnerLookup },
  editor?: { store: EditorStore; lookup: OwnerLookup },
  publishing?: { store: PublishingStore; lookup: OwnerLookup },
  admin?: { store: AdminStore; adminUserId?: string },
  directory?: DirectoryStore,
  uploads?: { store?: FileStore; storage?: FileStorage; lookup: OwnerLookup },
  ai?: Omit<AiRouteDependencies, 'readers'>,
  posts?: { store: PostStore; lookup: OwnerLookup },
  reactions?: { store: ReactionStore; lookup: OwnerLookup },
  feed?: FeedStore,
) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_request, response, next) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  // The 3D element's classic build: pieces load it from this app, never from a CDN.
  app.get('/vendor/model-viewer.min.js', (_request, response) => {
    response.set('Cache-Control', 'public, max-age=0, must-revalidate');
    response.sendFile('model-viewer-umd.min.js', { root: vendorDirectory });
  });
  if (uploads) app.use(createFileRoutes(uploads.store, uploads.storage));
  if (identity?.configured && identity.publishableKey) {
    const authenticate = clerkMiddleware({ publishableKey: identity.publishableKey });
    app.use((request, response, next) => {
      if (/^\/api\/(?:me|workspace|editor|publishing|writing|admin|uploads|ai|download)(?:\/|$)/.test(request.path)
          || /^\/api\/(?:pieces|posts)\/[^/]+\/love\/?$/.test(request.path)) {
        return authenticate(request, response, next);
      }
      next();
    });
  }
  if (uploads) app.use('/api', createUploadRoutes(uploads.store, uploads.storage, {
    readUserId: identity?.readers.readUserId ?? (() => null),
    lookup: uploads.lookup,
    configured: Boolean(identity?.configured && identity.publishableKey),
  }));
  app.use(express.json({ limit: '1mb' }));
  if (ai) app.use('/api', createAiRoutes({
    ...ai,
    editorStore: editor?.store ?? ai.editorStore,
    readers: {
      readUserId: identity?.readers.readUserId ?? (() => null),
      lookup: workspace?.lookup ?? { async findArtistByClerkUserId() { return null; } },
      configured: Boolean(identity?.configured && identity.publishableKey),
    },
  }));
  app.use('/api', createRoutes(store));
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
  if (workspace) {
    app.use('/api', createWorkspaceRoutes(workspace.store, {
      readUserId: identity?.readers.readUserId ?? (() => null),
      lookup: workspace.lookup,
      configured: Boolean(identity?.configured && identity.publishableKey),
    }));
  }
  if (editor) {
    app.use('/api', createEditorRoutes(editor.store, {
      readUserId: identity?.readers.readUserId ?? (() => null),
      lookup: editor.lookup,
      configured: Boolean(identity?.configured && identity.publishableKey),
    }));
  }
  if (editor) {
    app.use('/api', createDownloadRoutes({
      pieces: editor.store, files: uploads?.store, storage: uploads?.storage,
      modelScriptPath: `${vendorDirectory}model-viewer-umd.min.js`,
    }, {
      readUserId: identity?.readers.readUserId ?? (() => null),
      lookup: editor.lookup,
      configured: Boolean(identity?.configured && identity.publishableKey),
    }));
  }
  if (publishing) {
    app.use('/api', createPublishingRoutes(publishing.store, {
      readUserId: identity?.readers.readUserId ?? (() => null),
      lookup: publishing.lookup,
      configured: Boolean(identity?.configured && identity.publishableKey),
    }));
  }
  if (posts) app.use('/api', createPostRoutes(posts.store, {
    readUserId: identity?.readers.readUserId ?? (() => null), lookup: posts.lookup,
    configured: Boolean(identity?.configured && identity.publishableKey),
  }));
  if (reactions) app.use('/api', createReactionRoutes(reactions.store, {
    readUserId: identity?.readers.readUserId ?? (() => null), lookup: reactions.lookup,
    configured: Boolean(identity?.configured && identity.publishableKey),
  }));
  if (admin) {
    app.use('/api', createAdminRoutes(admin.store, {
      readUserId: identity?.readers.readUserId ?? (() => null),
      adminUserId: admin.adminUserId,
    }));
  }
  app.use((error: unknown, request: express.Request, response: express.Response, next: express.NextFunction) => {
    if (/^\/api(?:\/|$)/.test(request.path) && error && typeof error === 'object' && 'type' in error && error.type === 'entity.parse.failed') {
      return response.status(400).json({ error: 'invalid_json' });
    }
    if (error && typeof error === 'object' && 'type' in error && error.type === 'entity.too.large') {
      return response.status(413).json({ error: 'too_large' });
    }
    return next(error);
  });
  app.use(express.static(webDirectory));
  app.get(/^\/(?!api(?:\/|$)).*/, (_request, response) => {
    response.sendFile(indexFile);
  });
  return app;
}
