import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import type express from 'express';
import { createApp } from '../src/server/app.js';
import { SKY_DEFAULTS, type SkyTheme } from '../src/core/skyTheme.js';
import type { AdminStore } from '../src/server/db/adminStore.js';
import type { IdentityStore } from '../src/server/db/identityStore.js';
import type { Store } from '../src/server/db/store.js';

// The composed app, so a sky router mounted after the admin catch-all would fail here.
async function start(adminUserId?: string) {
  const calls: string[] = [];
  let row: SkyTheme | undefined;
  const app = createApp({} as Store, {
    store: {} as IdentityStore,
    readers: {
      readUserId: (request: unknown) => (request as express.Request).headers.authorization ?? null,
      async readClerkProfile() { throw new Error('unused'); },
    },
  }, undefined, undefined, undefined, {
    store: {} as AdminStore, adminUserId,
    sky: {
      async read() { return row; },
      async write(theme) { calls.push('write'); row = theme; },
      async reset() { calls.push('reset'); row = undefined; },
    },
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  return {
    calls,
    read: async () => (await (await fetch(`${base}/sky-theme`)).json()) as { theme: SkyTheme },
    send: (method: 'PUT' | 'DELETE', authorization?: string, body?: string) => fetch(`${base}/admin/sky-theme`, {
      method, headers: { ...(authorization ? { authorization } : {}), 'content-type': 'application/json' },
      ...(body === undefined ? {} : { body }),
    }),
    async close() { server.close(); await once(server, 'close'); },
  };
}

test('sky writes refuse with 503, 401 and 403 without touching the store', async () => {
  for (const [adminUserId, user, status, error] of [
    [undefined, 'owner', 503, 'admin_not_configured'],
    ['owner', undefined, 401, 'unauthorized'],
    ['owner', 'other', 403, 'forbidden'],
  ] as const) {
    const app = await start(adminUserId);
    try {
      for (const method of ['PUT', 'DELETE'] as const) {
        const response = await app.send(method, user, method === 'PUT' ? JSON.stringify(SKY_DEFAULTS) : undefined);
        assert.equal(response.status, status);
        assert.deepEqual(await response.json(), { error });
      }
      assert.deepEqual(app.calls, []);
    } finally { await app.close(); }
  }
});

test('the public read, a validated save and a reset', async () => {
  const app = await start('owner');
  try {
    assert.deepEqual(await app.read(), { theme: SKY_DEFAULTS });
    for (const body of ['{', '{}', '[]', JSON.stringify({ ...SKY_DEFAULTS, extra: 1 }), JSON.stringify({ ...SKY_DEFAULTS, starCount: 999 }), undefined]) {
      assert.equal((await app.send('PUT', 'owner', body)).status, 400, String(body));
    }
    assert.deepEqual(app.calls, []);
    const dim = { ...SKY_DEFAULTS, page: { ...SKY_DEFAULTS.page, muted: '#555555' } };
    const refused = await app.send('PUT', 'owner', JSON.stringify(dim));
    assert.equal(refused.status, 400);
    assert.deepEqual(await refused.json(), { error: 'low_contrast', field: 'Muted text colour' });
    assert.deepEqual(app.calls, []);
    const next = { ...SKY_DEFAULTS, enabled: false, starCount: 60, sky: { ...SKY_DEFAULTS.sky, grid: '#123456' } };
    assert.equal((await app.send('PUT', 'owner', JSON.stringify(next))).status, 200);
    assert.deepEqual(await app.read(), { theme: next });
    const reset = await app.send('DELETE', 'owner');
    assert.equal(reset.status, 200);
    assert.deepEqual(await reset.json(), { theme: SKY_DEFAULTS });
    assert.deepEqual(await app.read(), { theme: SKY_DEFAULTS });
    assert.deepEqual(app.calls, ['write', 'reset']);
  } finally { await app.close(); }
});
