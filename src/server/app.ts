import express from 'express';
import { fileURLToPath } from 'node:url';

const webDirectory = fileURLToPath(new URL('../../dist/web/', import.meta.url));
const indexFile = fileURLToPath(new URL('../../dist/web/index.html', import.meta.url));

export function createApp() {
  const app = express();
  app.use(express.static(webDirectory));
  app.get(/^\/(?!api(?:\/|$)).*/, (_request, response) => {
    response.sendFile(indexFile);
  });
  return app;
}
