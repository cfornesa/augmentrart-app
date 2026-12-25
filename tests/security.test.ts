import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { createApp } from '../src/server/app.js';
import type { Store } from '../src/server/db/store.js';

async function withApp(run: (url: string) => Promise<void>) {
  const server = createApp({} as Store).listen(0, '127.0.0.1');
  await once(server, 'listening');
  try { await run('http://127.0.0.1:' + (server.address() as AddressInfo).port); }
  finally { server.close(); await once(server, 'close'); }
}

test('instrument responses include nosniff', async () => {
  await withApp(async url => {
    const response = await fetch(url + '/vendor/instruments/model.task', { method: 'HEAD' });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  });
});

test('unexpected errors return a generic answer without a stack', async () => {
  await withApp(async url => {
    const response = await fetch(url + '/vendor/instruments/wasm/%ZZ');
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { error: 'server_error' });
  });
});
