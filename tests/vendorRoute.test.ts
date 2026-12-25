import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import type { Store } from '../src/server/db/store.js';
import { createApp } from '../src/server/app.js';

test('the vendor route answers the 3D element script with a JavaScript content type', async (t) => {
  const server = createApp({} as Store).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const response = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/vendor/model-viewer.min.js`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
  assert.match(response.headers.get('content-type') ?? '', /^(application|text)\/javascript/);
  assert.match(await response.text(), /model-viewer/);
});
