import { Router } from 'express';
import { buildPieceDocument } from '../core/pieceDocument.js';
import type { PostgresSurfaceStore } from './db/surfaceStore.js';
import type { PostgresAdditionsStore } from './db/additionsStore.js';
import type { Store } from './db/store.js';

const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 100;

function wholeNumber(value: unknown, fallback: number): number {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : fallback;
}

export function createRoutes(store: Store, additions?: PostgresAdditionsStore, surfaces?: PostgresSurfaceStore): Router {
  const router = Router();

  router.get('/pieces', async (request, response) => {
    try {
      const requestedLimit = wholeNumber(request.query.limit, DEFAULT_LIMIT);
      const limit = Math.min(requestedLimit || DEFAULT_LIMIT, MAX_LIMIT);
      const offset = wholeNumber(request.query.offset, 0);
      const result = await store.listPublicPieces(limit, offset, request.query.room === 'platform');
      response.json({ ...result, limit, offset });
    } catch (error) {
      console.error('GET /pieces failed', error);
      response.status(500).json({ error: 'server_error' });
    }
  });

  router.get('/pieces/:slug/render', async (request, response) => {
    try {
      const piece = await store.getPublicPieceBySlug(request.params.slug);
      if (!piece) return response.status(404).json({ error: 'not_found' });
      response.setHeader('Content-Security-Policy', 'sandbox allow-scripts');
      response.type('html').send(buildPieceDocument({ title: piece.title, version: piece.version, additions: (await additions?.read(piece.slug))?.record, surface: (await surfaces?.read(piece.slug))?.surface }));
    } catch (error) {
      console.error('GET /pieces/:slug/render failed', error);
      response.status(500).json({ error: 'server_error' });
    }
  });

  router.get('/pieces/:slug', async (request, response) => {
    try {
      const piece = await store.getPublicPieceBySlug(request.params.slug);
      if (!piece) return response.status(404).json({ error: 'not_found' });
      const { slug, title, description, artist, version, loveCount } = piece;
      const record = (await additions?.read(slug))?.record;
      const surface = (await surfaces?.read(slug))?.surface;
      response.json({ piece: { slug, title, description, artist, version, loveCount, ...(piece.forkSource ? {forkSource:piece.forkSource} : {}), ...(record ? { additions: record } : {}), ...(surface ? { surface } : {}) } });
    } catch (error) {
      console.error('GET /pieces/:slug failed', error);
      response.status(500).json({ error: 'server_error' });
    }
  });

  router.get('/artists/:slug', async (request, response) => {
    try {
      const limit = Math.min(wholeNumber(request.query.limit, DEFAULT_LIMIT) || DEFAULT_LIMIT, MAX_LIMIT);
      const offset = wholeNumber(request.query.offset, 0);
      const artist = await store.getArtistWithPublicPieces(request.params.slug, limit, offset);
      if (!artist) return response.status(404).json({ error: 'not_found' });
      response.json(artist);
    } catch (error) {
      console.error('GET /artists/:slug failed', error);
      response.status(500).json({ error: 'server_error' });
    }
  });

  return router;
}
