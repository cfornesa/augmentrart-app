import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import type { ArtistProfile } from '../src/core/artistProfile.js';
import { createIdentityRoutes, type IdentityReaders } from '../src/server/features/identity/routes.js';
import type { IdentityStore } from '../src/server/db/identityStore.js';

type MemoryArtist = ArtistProfile & { directoryListed: boolean; photoUrl: string | null; photoPublic: boolean; accent: string | null; deleted: boolean };
function memoryStore(): IdentityStore & { profiles: Map<string, MemoryArtist>; creates: number } {
  const profiles = new Map<string, ArtistProfile & { directoryListed: boolean; photoUrl: string | null; photoPublic: boolean; accent: string | null; deleted: boolean }>();
  const slugs = new Set(['reserved-world']);
  return {
    profiles, creates: 0,
    async findByClerkUserId(id) { return profiles.get(id) ?? null; },
    async createForClerkUserId(id, profile) {
      if (slugs.has(profile.slug)) return 'slug_taken';
      slugs.add(profile.slug);
      profiles.set(id, { ...profile, directoryListed: profile.directoryListed ?? false, photoUrl: null, photoPublic: false, accent: null, deleted: false });
      this.creates++;
      return profiles.get(id)!;
    },
    async updateByClerkUserId(id, profile) {
      if (!profiles.has(id)) return null;
      if ([...slugs].includes(profile.slug) && profiles.get(id)?.slug !== profile.slug) return 'slug_taken';
      slugs.add(profile.slug);
      const updated = { ...profile, directoryListed: profile.directoryListed ?? profiles.get(id)!.directoryListed, photoUrl: profiles.get(id)!.photoUrl, photoPublic: profile.photoPublic ?? profiles.get(id)!.photoPublic, accent: profile.accent === undefined ? profiles.get(id)!.accent : profile.accent, deleted: false };
      profiles.set(id, updated);
      return updated;
    },
    async softDeleteByClerkUserId(id) {
      const profile = profiles.get(id);
      if (!profile || profile.deleted) return false;
      profiles.set(id, { ...profile, deleted: true });
      return true;
    },
    async refreshPhoto(id, photoUrl) { const profile = profiles.get(id); if (profile) profiles.set(id, { ...profile, photoUrl }); },
  };
}

async function withServer(run: (url: string) => Promise<void>, configured = true) {
  const store = memoryStore();
  const readers: IdentityReaders = {
    readUserId: (request) => (request as { headers?: Record<string, string> }).headers?.authorization === 'Bearer test-session' ? 'clerk-user-1' : null,
    readClerkProfile: async () => ({ fullName: 'Ada Lovelace', hasImage: true, imageUrl: 'https://img.test/profile.png' }),
  };
  const app = express();
  app.use(express.json());
  app.use('/api', createIdentityRoutes(store, readers, configured));
  const server = app.listen(0, '127.0.0.1');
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
      assert.deepEqual(body.artist, { slug: 'ada-lovelace', name: 'Ada Lovelace', bio: '', directoryListed: false, photoUrl: 'https://img.test/profile.png', photoPublic: false, accent: null });
      assert.equal(JSON.stringify(body).includes('clerk-user-1'), false);
    }
  });
  assert.equal(store.creates, 1);
});

test('a Clerk default image address is not stored when hasImage is false', async () => {
  const store = memoryStore();
  const app = express(); app.use(express.json());
  app.use('/api', createIdentityRoutes(store, {
    readUserId: () => 'clerk-user-1',
    readClerkProfile: async () => ({ fullName: 'Ada Lovelace', hasImage: false, imageUrl: 'https://img.test/default-avatar.png' }),
  }, true));
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/me`, { headers: { authorization: 'Bearer test-session' } });
    assert.equal(response.status, 200);
    assert.equal(((await response.json()) as { artist: { photoUrl: string | null } }).artist.photoUrl, null);
    assert.equal(store.profiles.get('clerk-user-1')?.photoUrl, null);
  } finally { server.close(); await once(server, 'close'); }
});

test('account deletion answers 204 once, then 410 without creating another artist', async () => {
  let readClerkProfileCalls = 0;
  const store = memoryStore();
  const readers: IdentityReaders = {
    readUserId: (request) => (request as { headers?: Record<string, string> }).headers?.authorization === 'Bearer test-session' ? 'clerk-user-1' : null,
    readClerkProfile: async () => { readClerkProfileCalls++; return { fullName: 'Ada Lovelace', hasImage: true, imageUrl: 'https://img.test/profile.png' }; },
  };
  const app = express();
  app.use(express.json());
  app.use('/api', createIdentityRoutes(store, readers, true));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  const url = `http://127.0.0.1:${port}/api/me`;
  const headers = { authorization: 'Bearer test-session', 'content-type': 'application/json' };
  try {
    assert.equal((await fetch(url, { headers })).status, 200);
    const deletion = await fetch(url, { method: 'DELETE', headers });
    assert.equal(deletion.status, 204);
    assert.equal(await deletion.text(), '');
    for (const request of [
      fetch(url, { headers }),
      fetch(url, { method: 'PATCH', headers, body: JSON.stringify({ name: 'Ada', slug: 'ada', bio: '' }) }),
      fetch(url, { method: 'DELETE', headers }),
    ]) {
      const response = await request;
      assert.equal(response.status, 410);
      assert.deepEqual(await response.json(), { error: 'account_deleted' });
    }
    assert.equal(store.creates, 1);
    assert.equal(readClerkProfileCalls, 1);
    assert.equal(store.profiles.get('clerk-user-1')?.deleted, true);
  } finally {
    server.close();
    await once(server, 'close');
  }
});

test('profile can be edited and invalid fields or taken slugs return specific errors', async () => {
  await withServer(async (url) => {
    const headers = { authorization: 'Bearer test-session', 'content-type': 'application/json' };
    await fetch(`${url}/api/me`, { headers: { authorization: headers.authorization } });
    const edit = await fetch(`${url}/api/me`, { method: 'PATCH', headers, body: JSON.stringify({ name: 'Grace Hopper', slug: 'grace-hopper', bio: 'Compiler pioneer', accent: 'coral' }) });
    assert.equal(edit.status, 200);
    assert.deepEqual(await edit.json(), { artist: { name: 'Grace Hopper', slug: 'grace-hopper', bio: 'Compiler pioneer', directoryListed: false, photoUrl: 'https://img.test/profile.png', photoPublic: false, accent: 'coral' } });
    const defaultAccent = await fetch(`${url}/api/me`, { method: 'PATCH', headers, body: JSON.stringify({ name: 'Grace Hopper', slug: 'grace-hopper', bio: 'Compiler pioneer', accent: null }) });
    assert.equal(((await defaultAccent.json()) as { artist: { accent: string | null } }).artist.accent, null);
    const invalidAccent = await fetch(`${url}/api/me`, { method: 'PATCH', headers, body: JSON.stringify({ name: 'Grace Hopper', slug: 'grace-hopper', bio: '', accent: 'ultraviolet' }) });
    assert.equal(invalidAccent.status, 400);
    assert.deepEqual(await invalidAccent.json(), { error: 'invalid', field: 'accent' });
    const invalid = await fetch(`${url}/api/me`, { method: 'PATCH', headers, body: JSON.stringify({ name: '', slug: 'grace-hopper', bio: '' }) });
    assert.equal(invalid.status, 400);
    assert.deepEqual(await invalid.json(), { error: 'invalid', field: 'name' });
    const taken = await fetch(`${url}/api/me`, { method: 'PATCH', headers, body: JSON.stringify({ name: 'Taken', slug: 'reserved-world', bio: '' }) });
    assert.equal(taken.status, 409);
    assert.deepEqual(await taken.json(), { error: 'slug_taken' });
  });
});

test('photo consent defaults off and remains independent of refreshed photo availability', async () => {
  let imageUrl: string | null = 'https://img.test/profile.png';
  let hasImage = true;
  const store = memoryStore();
  const readers: IdentityReaders = {
    readUserId: () => 'clerk-user-1', readClerkProfile: async () => ({ fullName: 'Ada Lovelace', hasImage, imageUrl }),
  };
  const app = express(); app.use(express.json()); app.use('/api', createIdentityRoutes(store, readers, true));
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  const { port } = server.address() as AddressInfo; const url = `http://127.0.0.1:${port}/api/me`;
  const headers = { authorization: 'Bearer test-session', 'content-type': 'application/json' };
  try {
    const initial = await (await fetch(url, { headers })).json() as { artist: { photoUrl: string | null; photoPublic: boolean } };
    assert.deepEqual([initial.artist.photoUrl, initial.artist.photoPublic], [imageUrl, false]);
    const body = (photoPublic?: boolean) => JSON.stringify({ name: 'Ada Lovelace', slug: 'ada-lovelace', bio: '', ...(photoPublic === undefined ? {} : { photoPublic }) });
    for (const [value, expected] of [[true, true], [undefined, true], [false, false]] as const) {
      const response = await fetch(url, { method: 'PATCH', headers, body: body(value) });
      assert.equal(((await response.json()) as { artist: { photoPublic: boolean } }).artist.photoPublic, expected);
    }
    imageUrl = 'https://img.test/stale-default-avatar.png';
    hasImage = false;
    const refreshed = await (await fetch(url, { headers })).json() as { artist: { photoUrl: string | null; photoPublic: boolean } };
    assert.deepEqual([refreshed.artist.photoUrl, refreshed.artist.photoPublic], [null, false]);
    assert.equal(store.profiles.get('clerk-user-1')?.photoUrl, null);
  } finally { server.close(); await once(server, 'close'); }
});

test('directory consent defaults off, can be toggled both ways, and is retained when absent', async () => {
  await withServer(async (url) => {
    const headers = { authorization: 'Bearer test-session', 'content-type': 'application/json' };
    const get = async () => (await fetch(`${url}/api/me`, { headers })).json() as Promise<{ artist: ArtistProfile & { directoryListed: boolean } }>;
    const body = (directoryListed?: boolean) => JSON.stringify({ name: 'Ada Lovelace', slug: 'ada-lovelace', bio: '', ...(directoryListed === undefined ? {} : { directoryListed }) });
    assert.equal((await get()).artist.directoryListed, false);
    for (const value of [true, undefined, false]) {
      const response = await fetch(`${url}/api/me`, { method: 'PATCH', headers, body: body(value) });
      assert.equal(response.status, 200);
      const expected = value === undefined ? true : value;
      assert.equal(((await response.json()) as { artist: { directoryListed: boolean } }).artist.directoryListed, expected);
    }
    const invalid = await fetch(`${url}/api/me`, { method: 'PATCH', headers, body: JSON.stringify({ name: 'Ada', slug: 'ada-lovelace', bio: '', directoryListed: 'true' }) });
    assert.equal(invalid.status, 400);
    assert.deepEqual(await invalid.json(), { error: 'invalid', field: 'directoryListed' });
  });
});
