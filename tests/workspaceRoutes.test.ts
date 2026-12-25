import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { createWorkspaceRoutes } from '../src/server/features/workspace/routes.js';
import type { OwnerArtist, OwnerLookup } from '../src/server/db/ownerLookup.js';
import type { WorkspacePiece, WorkspaceStore } from '../src/server/db/workspaceStore.js';
import { templates } from '../src/core/templates/index.js';

function fixture() {
  const artists = new Map<string, OwnerArtist>([
    ['clerk-user-1', { id: 1, deleted: false }], ['clerk-user-2', { id: 2, deleted: false }],
    ['clerk-deleted', { id: 3, deleted: true }],
  ]);
  const pieces = new Map<string, { artistId: number; item: WorkspacePiece; deleted: boolean }>();
  const created: Array<{ templateId: string | undefined; title: string }> = [];
  const lookup: OwnerLookup = { async findArtistByClerkUserId(id) { return artists.get(id) ?? null; } };
  const store: WorkspaceStore = {
    async listOwnPieces(artistId) {
      return [...pieces.values()].filter((piece) => piece.artistId === artistId && !piece.deleted).map(({ item }) => item);
    },
    async createDraft(artistId, title, templateId) {
      created.push({ templateId, title });
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const item = { slug, title, status: 'draft' as const, updatedAt: new Date(0).toISOString() };
      pieces.set(slug, { artistId, item, deleted: false });
      return { slug };
    },
    async softDeleteOwnPiece(artistId, slug) {
      const piece = pieces.get(slug);
      if (!piece || piece.artistId !== artistId || piece.deleted) return false;
      piece.deleted = true;
      return true;
    },
  };
  return { artists, lookup, pieces, store, created };
}

async function withServer(run: (url: string, data: ReturnType<typeof fixture>) => Promise<void>, configured = true) {
  const data = fixture();
  const app = express();
  app.use(express.json());
  app.use('/api', createWorkspaceRoutes(data.store, {
    configured,
    lookup: data.lookup,
    readUserId: (request) => {
      const auth = (request as { headers?: Record<string, string> }).headers?.authorization;
      return auth === 'Bearer user-1' ? 'clerk-user-1' : auth === 'Bearer user-2' ? 'clerk-user-2' : auth === 'Bearer deleted' ? 'clerk-deleted' : auth === 'Bearer no-artist' ? 'clerk-no-artist' : null;
    },
  }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  try { await run(`http://127.0.0.1:${port}`, data); }
  finally { server.close(); await once(server, 'close'); }
}

test('workspace guard returns 401, 503, no_artist, and account_deleted', async () => {
  await withServer(async (url) => {
    const signedOut = await fetch(`${url}/api/workspace/pieces`);
    assert.equal(signedOut.status, 401);
    assert.deepEqual(await signedOut.json(), { error: 'unauthorized' });
    const noArtist = await fetch(`${url}/api/workspace/pieces`, { headers: { authorization: 'Bearer no-artist' } });
    assert.equal(noArtist.status, 404);
    assert.deepEqual(await noArtist.json(), { error: 'no_artist' });
    const deleted = await fetch(`${url}/api/workspace/pieces`, { headers: { authorization: 'Bearer deleted' } });
    assert.equal(deleted.status, 410);
    assert.deepEqual(await deleted.json(), { error: 'account_deleted' });
  });
  await withServer(async (url) => {
    const response = await fetch(`${url}/api/workspace/pieces`, { headers: { authorization: 'Bearer user-1' } });
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'auth_not_configured' });
  }, false);
  await withServer(async (url) => {
    const response = await fetch(`${url}/api/workspace/pieces`, { headers: { authorization: 'Bearer no-artist' } });
    assert.equal(response.status, 404);
    const body = await response.json();
    assert.deepEqual(body, { error: 'no_artist' });
    assert.equal(JSON.stringify(body).includes('clerk-user'), false);
  });
});

test('workspace lists and deletes only the signed-in artist pieces', async () => {
  await withServer(async (url, data) => {
    const headers = { authorization: 'Bearer user-1', 'content-type': 'application/json' };
    const created = await fetch(`${url}/api/workspace/pieces`, { method: 'POST', headers, body: JSON.stringify({ title: 'First World' }) });
    assert.equal(created.status, 201);
    const createdBody = await created.json() as { piece: { slug: string } };
    assert.equal(createdBody.piece.slug, 'first-world');
    assert.equal(JSON.stringify(createdBody).includes('clerk-user-1'), false);
    data.pieces.set('other-world', {
      artistId: 2, deleted: false,
      item: { slug: 'other-world', title: 'Other world', status: 'draft', updatedAt: new Date(0).toISOString() },
    });
    const listed = await fetch(`${url}/api/workspace/pieces`, { headers });
    assert.deepEqual((await listed.json() as { pieces: WorkspacePiece[] }).pieces.map((piece) => piece.slug), ['first-world']);
    const foreignDelete = await fetch(`${url}/api/workspace/pieces/other-world`, { method: 'DELETE', headers });
    assert.equal(foreignDelete.status, 404);
    assert.deepEqual(await foreignDelete.json(), { error: 'not_found' });
    assert.equal(data.pieces.get('other-world')?.deleted, false);
    const ownDelete = await fetch(`${url}/api/workspace/pieces/first-world`, { method: 'DELETE', headers });
    assert.equal(ownDelete.status, 204);
    assert.deepEqual((await (await fetch(`${url}/api/workspace/pieces`, { headers })).json() as { pieces: WorkspacePiece[] }).pieces, []);
  });
});

test('workspace creates each template and rejects an unknown template id', async () => {
  await withServer(async (url, data) => {
    for (const template of templates) {
      const response = await fetch(`${url}/api/workspace/pieces`, {
        method: 'POST', headers: { authorization: 'Bearer user-1', 'content-type': 'application/json' },
        body: JSON.stringify({ templateId: template.id }),
      });
      assert.equal(response.status, 201);
      assert.equal(data.created.at(-1)?.templateId, template.id);
    }
    const unknown = await fetch(`${url}/api/workspace/pieces`, {
      method: 'POST', headers: { authorization: 'Bearer user-1', 'content-type': 'application/json' },
      body: JSON.stringify({ templateId: 'unknown' }),
    });
    assert.equal(unknown.status, 400);
    assert.deepEqual(await unknown.json(), { error: 'invalid', field: 'templateId' });
  });
});
