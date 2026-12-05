import express from 'express';
import { fileURLToPath } from 'node:url';
import { createRoutes } from './routes.js';
import type { Store } from './db/store.js';

const webDirectory = fileURLToPath(new URL('../../dist/web/', import.meta.url));
const indexFile = fileURLToPath(new URL('../../dist/web/index.html', import.meta.url));

export function createApp(store: Store) {
  const app = express();
  app.use('/api', createRoutes(store));
  app.use(express.static(webDirectory));
  app.get(/^\/(?!api(?:\/|$)).*/, (_request, response) => {
    response.sendFile(indexFile);
  });
  return app;
}
