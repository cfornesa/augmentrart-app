import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import type { OwnerLookup } from '../src/server/db/ownerLookup.js';
import type { PublishingPiece, PublishingStore, PublishingWrite } from '../src/server/db/publishingStore.js';
import { createPublishingRoutes } from '../src/server/features/publishing/routes.js';

const lookup: OwnerLookup = { async findArtistByClerkUserId(id) { return id === 'owner' ? { id: 1, deleted: false } : id === 'other' ? { id: 2, deleted: false } : null; } };
const piece: PublishingPiece = { slug: 'mine', title: 'Mine', description: '', status: 'draft', currentVersionId: 4 };
async function withServer(run: (url: string) => Promise<void>, configured = true) {
  const store: PublishingStore = {
    async read(id, slug) { return id === 1 && slug === 'mine' ? piece : null; },
    async changeStatus(id, slug, to, description) { return id === 1 && slug === 'mine' ? { slug, title: 'Mine', description: description ?? '', status: to } : 'not_found'; },
    async changeDescription(id, slug, description) { return id === 1 && slug === 'mine' ? { slug, title: 'Mine', description, status: 'draft' } : null; },
  };
  const app = express(); app.use(express.json());
  app.use('/api', createPublishingRoutes(store, { lookup, configured, readUserId: (request) => (request as { headers?: Record<string, string> }).headers?.authorization === 'Bearer owner' ? 'owner' : (request as { headers?: Record<string, string> }).headers?.authorization === 'Bearer other' ? 'other' : null }));
  const server = app.listen(0); await once(server, 'listening'); const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try { await run(url); } finally { server.close(); await once(server, 'close'); }
}

test('publishing routes enforce auth, ownership, validation, transitions, and description semantics', async () => {
  await withServer(async (url) => {
    const request = (path: string, method = 'GET', body?: unknown, authorization = 'Bearer owner') => fetch(`${url}${path}`, { method, headers: { authorization, 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    let response = await request('/api/publishing/pieces/mine', 'GET', undefined, ''); assert.equal(response.status, 401);
    response = await request('/api/publishing/pieces/mine'); assert.equal(response.status, 200); assert.deepEqual(await response.json(), { piece: { slug: 'mine', title: 'Mine', description: '', status: 'draft' } });
    response = await request('/api/publishing/pieces/mine', 'GET', undefined, 'Bearer other'); assert.equal(response.status, 404);
    response = await request('/api/publishing/pieces/mine/status', 'POST', { to: 'draft' }); assert.equal(response.status, 409); assert.deepEqual(await response.json(), { error: 'not_allowed' });
    response = await request('/api/publishing/pieces/mine/status', 'POST', { to: 'active', description: 'Live' }); assert.equal(response.status, 200); assert.equal((await response.json() as { piece: PublishingWrite }).piece.description, 'Live');
    response = await request('/api/publishing/pieces/mine/status', 'POST', { to: 'active', description: 'x'.repeat(1001) }); assert.equal(response.status, 400);
    response = await request('/api/publishing/pieces/mine', 'PATCH', { description: '' }); assert.equal(response.status, 200);
    response = await request('/api/publishing/pieces/missing'); assert.equal(response.status, 404);
  });
  await withServer(async (url) => { const response = await fetch(`${url}/api/publishing/pieces/mine`); assert.equal(response.status, 503); }, false);
});
