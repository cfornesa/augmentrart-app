import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import type { DirectoryArtist, DirectoryStore } from '../src/server/db/directoryStore.js';
import type { Store } from '../src/server/db/store.js';
import { createApp } from '../src/server/app.js';

const publicStore: Store = {
  async listPublicPieces() { return { pieces: [], total: 0 }; },
  async getPublicPieceBySlug() { return null; },
  async getArtistWithPublicPieces() { return null; },
};

test('public directory route is uncached, keyless, and reflects consent changes immediately', async () => {
  let artists: DirectoryArtist[] = [];
  const directoryStore: DirectoryStore = { async listListedArtists() { return artists; } };
  const app = createApp(publicStore, {
    store: {} as never,
    readers: { readUserId: () => null, readClerkProfile: async () => ({}) },
    publishableKey: 'test-key', configured: true,
  }, undefined, undefined, undefined, undefined, directoryStore).listen(0, '127.0.0.1');
  await once(app, 'listening');
  const { port } = app.address() as AddressInfo;
  const url = `http://127.0.0.1:${port}`;
  try {
    const empty = await fetch(`${url}/api/directory`);
    assert.equal(empty.status, 200);
    assert.equal(empty.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await empty.json(), { artists: [] });

    artists = [{ slug: 'ada-lovelace', name: 'Ada Lovelace', bio: 'Computes small worlds.' }];
    const listed = await fetch(`${url}/api/directory`);
    const body = await listed.json();
    assert.deepEqual(body, { artists });
    assert.equal(JSON.stringify(body).includes('private-clerk-id'), false);
    assert.equal(JSON.stringify(body).includes('@example.com'), false);

    artists = [];
    assert.deepEqual(await (await fetch(`${url}/api/directory`)).json(), { artists: [] });
    assert.deepEqual(await (await fetch(`${url}/api/pieces`)).json(), { pieces: [], total: 0, limit: 24, offset: 0 });
  } finally {
    app.close();
    await once(app, 'close');
  }
});
