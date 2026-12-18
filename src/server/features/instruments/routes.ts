import { Router } from 'express';
import { instrumentBundle, vision, model } from '../../instrumentAssets.js';
export function createInstrumentRoutes() {
  const router = Router();
  router.get('/vendor/instruments/engine.js', async (_req, res, next) => {
    try { res.type('js').send(await instrumentBundle()); } catch (error) { next(error); }
  });
  router.get('/vendor/instruments/model.task', (_req, res) => { res.sendFile(model); });
  router.get('/vendor/instruments/wasm/:file', (req, res) => {
    if (!/^vision_wasm_(?:module_)?internal\.(?:js|wasm)$/.test(req.params.file)) return res.sendStatus(404);
    res.set('Access-Control-Allow-Origin', '*').sendFile(req.params.file, { root: vision });
  });
  return router;
}
