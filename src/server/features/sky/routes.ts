import { Router, type Request, type Response } from 'express';
import { SKY_DEFAULTS, lowContrast, skyTheme, validSkyTheme } from '../../../core/skyTheme.js';
import type { SkyThemeStore } from '../../db/skyThemeStore.js';

type Readers = {
  readUserId(request: unknown): Promise<string | null> | string | null;
  adminUserId?: string;
};

// No catch-all here: unmatched paths fall through to the routers mounted after this one.
export function createSkyRoutes(store: SkyThemeStore, readers: Readers): Router {
  const router = Router();
  // The same 503, 401, 403 guard as the admin routes; features do not import each other.
  async function authorize(request: Request, response: Response): Promise<boolean> {
    if (!readers.adminUserId) { response.status(503).json({ error: 'admin_not_configured' }); return false; }
    const userId = await readers.readUserId(request);
    if (!userId) { response.status(401).json({ error: 'unauthorized' }); return false; }
    if (userId !== readers.adminUserId) { response.status(403).json({ error: 'forbidden' }); return false; }
    return true;
  }
  const serverError = (response: Response) => response.status(500).json({ error: 'server_error' });

  router.get('/sky-theme', async (_request, response) => {
    try { return response.json({ theme: skyTheme(await store.read()) }); }
    catch { return serverError(response); }
  });
  router.put('/admin/sky-theme', async (request, response) => {
    try {
      if (!await authorize(request, response)) return;
      if (!validSkyTheme(request.body)) return response.status(400).json({ error: 'invalid' });
      const failing = lowContrast(request.body);
      if (failing) return response.status(400).json({ error: 'low_contrast', field: failing.pair });
      await store.write(request.body);
      return response.json({ theme: request.body });
    } catch { return serverError(response); }
  });
  router.delete('/admin/sky-theme', async (request, response) => {
    try {
      if (!await authorize(request, response)) return;
      await store.reset();
      return response.json({ theme: SKY_DEFAULTS });
    } catch { return serverError(response); }
  });
  return router;
}
