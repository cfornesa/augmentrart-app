import express from 'express';
import { clerkMiddleware } from '@clerk/express';
import { fileURLToPath } from 'node:url';
import { createRoutes } from './routes.js';
import { createIdentityRoutes, type IdentityReaders } from './features/identity/routes.js';
import type { IdentityStore } from './db/identityStore.js';
import type { Store } from './db/store.js';
import type { OwnerLookup } from './db/ownerLookup.js';
import type { WorkspaceStore } from './db/workspaceStore.js';
import { createWorkspaceRoutes } from './features/workspace/routes.js';

const webDirectory = fileURLToPath(new URL('../../dist/web/', import.meta.url));
const indexFile = fileURLToPath(new URL('../../dist/web/index.html', import.meta.url));

export function createApp(
  store: Store,
  identity?: { store: IdentityStore; readers: IdentityReaders; publishableKey?: string; configured?: boolean },
  workspace?: { store: WorkspaceStore; lookup: OwnerLookup },
) {
  const app = express();
  app.use(express.json());
  app.use('/api', createRoutes(store));
  if (identity) {
    const configured = Boolean(identity.configured && identity.publishableKey);
    const identityRoutes = createIdentityRoutes(identity.store, identity.readers, configured);
    if (configured && identity.publishableKey) {
      const authenticate = clerkMiddleware({ publishableKey: identity.publishableKey });
      app.use((request, response, next) => {
        if (/^\/api\/(?:me|workspace)(?:\/|$)/.test(request.path)) {
          return authenticate(request, response, next);
        }
        next();
      });
      app.use('/api', identityRoutes);
    } else {
      app.use('/api', identityRoutes);
    }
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
  app.use(express.static(webDirectory));
  app.get(/^\/(?!api(?:\/|$)).*/, (_request, response) => {
    response.sendFile(indexFile);
  });
  return app;
}
