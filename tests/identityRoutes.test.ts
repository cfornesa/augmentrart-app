import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import type { ArtistProfile } from '../src/core/artistProfile.js';
import { createIdentityRoutes, type IdentityReaders } from '../src/server/features/identity/routes.js';
import type { IdentityStore } from '../src/server/db/identityStore.js';

function memoryStore(): IdentityStore & { profiles: Map<string, ArtistProfile>; creates: number } {
  const profiles = new Map<string, ArtistProfile>();
  const slugs = new Set(['reserved-world']);
  return {
    profiles, creates: 0,
    async findByClerkUserId(id) { return profiles.get(id) ?? null; },
    async createForClerkUserId(id, profile) {
      if (slugs.has(profile.slug)) return 'slug_taken';
      slugs.add(profile.slug);
      profiles.set(id, profile);
      this.creates++;
      return profile;
    },
    async updateByClerkUserId(id, profile) {
      if (!profiles.has(id)) return null;
      if ([...slugs].includes(profile.slug) && profiles.get(id)?.slug !== profile.slug) return 'slug_taken';
      slugs.add(profile.slug);
      profiles.set(id, profile);
      return profile;
    },
  };
}

async function withServer(run: (url: string) => Promise<void>, configured = true) {
  const store = memoryStore();
  const readers: IdentityReaders = {
    readUserId: (request) => (request as { headers?: Record<string, string> }).headers?.authorization === 'Bearer test-session' ? 'clerk-user-1' : null,
    readClerkProfile: async () => ({ fullName: 'Ada Lovelace' }),
  };
  const app = express();
  app.use(express.json());
  app.use('/api', createIdentityRoutes(store, readers, configured));
  const server = app.listen(0);
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  try { await run(`http://127.0.0.1:${port}`); }
  finally { server.close(); await once(server, 'close'); }
  return store;
}

test('identity routes handle unauthenticated and unconfigured requests', async () => {
  await withServer(async (url) => {
    const response = await fetch(`${url}/api/me`);
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: 'unauthorized' });
  });
  await withServer(async (url) => {
    const response = await fetch(`${url}/api/me`);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'auth_not_configured' });
  }, false);
});

test('first signed in call creates once and later call returns the saved artist', async () => {
  const store = await withServer(async (url) => {
    for (let i = 0; i < 2; i++) {
      const response = await fetch(`${url}/api/me`, { headers: { authorization: 'Bearer test-session' } });
      assert.equal(response.status, 200);
      const body = await response.json() as { artist: ArtistProfile };
      assert.deepEqual(body.artist, { slug: 'ada-lovelace', name: 'Ada Lovelace', bio: '' });
      assert.equal(JSON.stringify(body).includes('clerk-user-1'), false);
    }
  });
  assert.equal(store.creates, 1);
});

test('profile can be edited and invalid fields or taken slugs return specific errors', async () => {
  await withServer(async (url) => {
    const headers = { authorization: 'Bearer test-session', 'content-type': 'application/json' };
    await fetch(`${url}/api/me`, { headers: { authorization: headers.authorization } });
    const edit = await fetch(`${url}/api/me`, { method: 'PATCH', headers, body: JSON.stringify({ name: 'Grace Hopper', slug: 'grace-hopper', bio: 'Compiler pioneer' }) });
    assert.equal(edit.status, 200);
    assert.deepEqual(await edit.json(), { artist: { name: 'Grace Hopper', slug: 'grace-hopper', bio: 'Compiler pioneer' } });
    const invalid = await fetch(`${url}/api/me`, { method: 'PATCH', headers, body: JSON.stringify({ name: '', slug: 'grace-hopper', bio: '' }) });
    assert.equal(invalid.status, 400);
    assert.deepEqual(await invalid.json(), { error: 'invalid', field: 'name' });
    const taken = await fetch(`${url}/api/me`, { method: 'PATCH', headers, body: JSON.stringify({ name: 'Taken', slug: 'reserved-world', bio: '' }) });
    assert.equal(taken.status, 409);
    assert.deepEqual(await taken.json(), { error: 'slug_taken' });
  });
});
