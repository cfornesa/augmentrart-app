import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { createApp } from '../src/server/app.js';
import type { Store } from '../src/server/db/store.js';
import type { IdentityStore } from '../src/server/db/identityStore.js';
import type { EditorPiece, EditorStore, EditorView } from '../src/server/db/editorStore.js';
import type { OwnerArtist, OwnerLookup } from '../src/server/db/ownerLookup.js';
import { createEditorRoutes } from '../src/server/features/editor/routes.js';

const codes = { htmlCode: '<h1>v1</h1>', cssCode: 'a{}', generatedCode: '1' };
function fixture() {
  const artists = new Map<string, OwnerArtist>([
    ['owner', { id: 1, deleted: false }], ['other', { id: 2, deleted: false }], ['deleted', { id: 3, deleted: true }],
  ]);
  const lookup: OwnerLookup = { async findArtistByClerkUserId(id) { return artists.get(id) ?? null; } };
  const piece: EditorPiece = { slug: 'mine', title: 'Mine', status: 'draft' };
  const v1 = { id: 11, versionNumber: 1, parentVersionId: null, createdAt: new Date(0).toISOString(), ...codes };
  let current = { id: v1.id, versionNumber: v1.versionNumber, ...codes };
  const versions: EditorView['versions'] = [v1];
  const store: EditorStore = {
    async read(id, slug) { return id === 1 && slug === 'mine' ? { piece, version: current, versions: [...versions] } : null; },
    async rename(id, slug, title) { if (id !== 1 || slug !== 'mine') return null; piece.title = title; return piece; },
    async save(id, slug, base, code) {
      if (id !== 1 || slug !== 'mine') return 'not_found';
      if (current.id !== base) return 'stale';
      current = { id: 12, versionNumber: 2, ...code };
      versions.unshift({ ...current, parentVersionId: base, createdAt: new Date(1).toISOString() }); return { piece, version: current, versions: [...versions] };
    },
    async undo() { return 'nothing_to_undo'; },
    async restore(id, slug, versionId) {
      if (id !== 1 || slug !== 'mine' || versionId !== 11) return 'not_found';
      current = { id: 13, versionNumber: 3, ...codes };
      versions.unshift({ ...current, parentVersionId: 12, createdAt: new Date(2).toISOString() }); return { piece, version: current, versions: [...versions] };
    },
    async softDeleteVersion(id, slug, versionId) {
      if (id !== 1 || slug !== 'mine') return false;
      return versionId === 13 ? 'current_version' : versionId === 12;
    },
  };
  return { lookup, store };
}

async function server(run: (url: string) => Promise<void>, configured = true) {
  const { lookup, store } = fixture();
  const app = express(); app.use(express.json());
  app.use('/api', createEditorRoutes(store, {
    lookup, configured,
    readUserId: (request) => (request as { headers?: Record<string, string> }).headers?.authorization === 'Bearer owner' ? 'owner' :
      (request as { headers?: Record<string, string> }).headers?.authorization === 'Bearer other' ? 'other' :
      (request as { headers?: Record<string, string> }).headers?.authorization === 'Bearer deleted' ? 'deleted' :
      (request as { headers?: Record<string, string> }).headers?.authorization === 'Bearer no-artist' ? 'missing-artist' : null,
  }));
  const instance = app.listen(0, '127.0.0.1'); await once(instance, 'listening');
  const url = `http://127.0.0.1:${(instance.address() as AddressInfo).port}`;
  try { await run(url); } finally { instance.close(); await once(instance, 'close'); }
}

test('editor routes return the guard, validation, stale, undo, remove, and ownership answers', async () => {
  await server(async (url) => {
    const request = (path: string, method = 'GET', body?: unknown, authorization = 'Bearer owner') => fetch(`${url}${path}`, {
      method, headers: { authorization, 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    let response = await request('/api/editor/pieces/mine', 'GET', undefined, '');
    assert.equal(response.status, 401); assert.deepEqual(await response.json(), { error: 'unauthorized' });
    response = await request('/api/editor/pieces/mine', 'GET', undefined, 'Bearer no-artist');
    assert.equal(response.status, 404); assert.deepEqual(await response.json(), { error: 'no_artist' });
    response = await request('/api/editor/pieces/mine', 'GET', undefined, 'Bearer deleted');
    assert.equal(response.status, 410); assert.deepEqual(await response.json(), { error: 'account_deleted' });
    response = await request('/api/editor/pieces/mine');
    assert.equal(response.status, 200);
    const read = await response.json() as EditorView;
    assert.deepEqual(read.piece.slug, 'mine');
    assert.deepEqual(Object.keys(read.version).sort(), ['cssCode', 'generatedCode', 'htmlCode', 'id', 'versionNumber']);
    response = await request('/api/editor/pieces/mine', 'GET', undefined, 'Bearer other');
    assert.equal(response.status, 404); assert.deepEqual(await response.json(), { error: 'not_found' });
    response = await request('/api/editor/pieces/mine', 'PATCH', { title: 4 });
    assert.equal(response.status, 400); assert.deepEqual(await response.json(), { error: 'invalid', field: 'title' });
    response = await request('/api/editor/pieces/mine', 'PATCH', { title: 'Renamed' });
    assert.equal(response.status, 200); assert.equal((await response.json() as { piece: EditorPiece }).piece.title, 'Renamed');
    response = await request('/api/editor/pieces/mine/versions', 'POST', { baseVersionId: 0, ...codes });
    assert.equal(response.status, 400); assert.deepEqual(await response.json(), { error: 'invalid', field: 'baseVersionId' });
    response = await request('/api/editor/pieces/mine/versions', 'POST', { baseVersionId: 11, ...codes, cssCode: 'x'.repeat(100001) });
    assert.equal(response.status, 400); assert.deepEqual(await response.json(), { error: 'invalid', field: 'cssCode' });
    response = await request('/api/editor/pieces/mine/versions', 'POST', { baseVersionId: 11, ...codes });
    assert.equal(response.status, 201);
    const saved = await response.json() as EditorView;
    assert.equal(saved.version.versionNumber, 2); assert.equal(saved.versions[0]?.parentVersionId, 11);
    response = await request('/api/editor/pieces/mine/versions', 'POST', { baseVersionId: 11, ...codes });
    assert.equal(response.status, 409); assert.deepEqual(await response.json(), { error: 'stale' });
    response = await request('/api/editor/pieces/mine/undo', 'POST', {});
    assert.equal(response.status, 409); assert.deepEqual(await response.json(), { error: 'nothing_to_undo' });
    response = await request('/api/editor/pieces/mine/restore', 'POST', { versionId: 999 });
    assert.equal(response.status, 404); assert.deepEqual(await response.json(), { error: 'not_found' });
    response = await request('/api/editor/pieces/mine/restore', 'POST', { versionId: 11 });
    assert.equal(response.status, 201);
    const restored = await response.json() as EditorView;
    assert.equal(restored.version.htmlCode, codes.htmlCode);
    assert.equal(restored.version.cssCode, codes.cssCode);
    assert.equal(restored.version.generatedCode, codes.generatedCode);
    response = await request('/api/editor/pieces/mine/versions/12', 'DELETE');
    assert.equal(response.status, 204);
    response = await request('/api/editor/pieces/mine/versions/13', 'DELETE');
    assert.equal(response.status, 409); assert.deepEqual(await response.json(), { error: 'current_version' });
    response = await request('/api/editor/pieces/missing', 'GET');
    assert.equal(response.status, 404); assert.deepEqual(await response.json(), { error: 'not_found' });
    for (const body of [saved, await (await request('/api/editor/pieces/mine')).json()]) {
      assert.equal(JSON.stringify(body).includes('owner'), false);
      assert.equal(JSON.stringify(body).includes('clerk'), false);
    }
  });
  await server(async (url) => {
    const response = await fetch(`${url}/api/editor/pieces/mine`);
    assert.equal(response.status, 503); assert.deepEqual(await response.json(), { error: 'auth_not_configured' });
  }, false);
});

test('the app rejects JSON requests over one megabyte with 413 too_large', async () => {
  const { lookup, store } = fixture();
  const app = createApp({} as Store, {
    store: {} as IdentityStore, readers: { readUserId: () => null, readClerkProfile: async () => ({}) }, configured: false,
  }, undefined, { store, lookup });
  const instance = app.listen(0, '127.0.0.1'); await once(instance, 'listening');
  const url = `http://127.0.0.1:${(instance.address() as AddressInfo).port}`;
  try {
    const response = await fetch(`${url}/api/editor/pieces/mine/versions`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ htmlCode: 'x'.repeat(1_100_000) }),
    });
    assert.equal(response.status, 413); assert.deepEqual(await response.json(), { error: 'too_large' });
  } finally { instance.close(); await once(instance, 'close'); }
});
