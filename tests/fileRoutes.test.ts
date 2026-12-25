import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { createFileRoutes } from '../src/server/features/uploads/routes.js';
import type { FileStore } from '../src/server/db/fileStore.js';
import type { FileStorage } from '../src/server/storage/fileStorage.js';
import { Readable } from 'node:stream';
import { issueFileToken } from '../src/server/fileToken.js';

test('file route checks access before conditional requests and streams permitted bytes', async () => {
  const id = 'a'.repeat(32); let isPublic = false; let live = true;
  const file = { id, artistId: 1, objectName: 'uploads/1/a.png', role: 'image' as const, contentType: 'image/png' as const, sizeBytes: 3, originalName: 'a.png', createdAt: new Date(0).toISOString(), revision: 1 };
  const store = { async findForServing(value: string) { return value === id && live ? { file, isPublic } : null; } } as unknown as FileStore;
  const storage = { async read() { return Readable.from([Buffer.from('png')]); } } as unknown as FileStorage;
  const app = express(); app.use(createFileRoutes(store, storage, 'secret'));
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/files/${id}`;
  try {
    const privateResponse = await fetch(url, { headers: { 'if-none-match': `"${id}"` } });
    assert.equal(privateResponse.status, 404); assert.deepEqual(await privateResponse.json(), { error: 'not_found' });
    const access = issueFileToken(id, 'secret');
    live = false;
    assert.equal((await fetch(url)).status, 404);
    assert.equal((await fetch(`${url}?access=${encodeURIComponent(access)}`)).status, 404);
    live = true;
    isPublic = true;
    const response = await fetch(url);
    assert.equal(response.status, 200); assert.equal(await response.text(), 'png'); assert.equal(response.headers.get('etag'), `"${id}-1"`);
    assert.equal(response.headers.get('content-type'), 'image/png');
    assert.equal(response.headers.get('cache-control'), 'no-cache');
    assert.equal(response.headers.get('content-length'), '3');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('content-security-policy'), "default-src 'none'; sandbox");
    assert.equal(response.headers.get('access-control-allow-origin'), '*');
    const conditional = await fetch(url, { headers: { 'if-none-match': `"${id}-1"` } }); assert.equal(conditional.status, 304);
    const privateAllowed = await fetch(`${url}?access=${encodeURIComponent(access)}`);
    assert.equal(privateAllowed.status, 200);
    isPublic = false;
    assert.equal((await fetch(url, { headers: { 'if-none-match': `"${id}"` } })).status, 404);
    const authorized = await fetch(`${url}?access=${encodeURIComponent(access)}`);
    assert.equal(authorized.headers.get('cache-control'), 'private, no-store');
    assert.deepEqual(await (await fetch(`${url.slice(0, -32)}bad`)).json(), { error: 'not_found' });
  } finally { server.close(); await once(server, 'close'); }
});

test('a file revision changes the ETag and serves the current bytes', async () => {
  const id = 'd'.repeat(32);
  const file = { id, artistId: 1, objectName: 'current', role: 'image' as const, contentType: 'image/png' as const, sizeBytes: 7, originalName: 'a.png', createdAt: new Date(0).toISOString(), revision: 2 };
  const store = { async findForServing() { return { file, isPublic: true }; } } as unknown as FileStore;
  const storage = { async read(name: string) { return Readable.from([Buffer.from(name)]); } } as unknown as FileStorage;
  const app = express(); app.use(createFileRoutes(store, storage));
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/files/${id}`;
  try {
    const old = await fetch(url, { headers: { 'if-none-match': `"${id}-1"` } });
    assert.equal(old.status, 200); assert.equal(old.headers.get('etag'), `"${id}-2"`); assert.equal(await old.text(), 'current');
    assert.equal((await fetch(url, { headers: { 'if-none-match': `"${id}-2"` } })).status, 304);
  } finally { server.close(); await once(server, 'close'); }
});
