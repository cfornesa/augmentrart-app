import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { getAuth } from '@clerk/express';
import { Pool } from 'pg';
import { createApp } from '../src/server/app.js';
import { PostgresEditorStore } from '../src/server/db/editorStore.js';
import type { Request } from 'express';

test('hosted Clerk wiring authenticates a signed-in fork caller', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const previous = { key: process.env.CLERK_JWT_KEY, secret: process.env.CLERK_SECRET_KEY };
  process.env.CLERK_JWT_KEY = publicKey.export({ type: 'spki', format: 'pem' }).toString();
  process.env.CLERK_SECRET_KEY = 'sk_test_ZXhhbXBsZQ';
  const publishableKey = 'pk_test_' + Buffer.from('example.clerk.accounts.dev$').toString('base64');
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const payload = encode({ alg: 'RS256', typ: 'JWT', kid: 'test', cat: 'cl_B7d4PD111AAA' }) + '.' +
    encode({ iss: 'https://example.clerk.accounts.dev', sub: 'user_test', sid: 'sess_test', iat: now, nbf: now - 5, exp: now + 300 });
  const token = payload + '.' + sign('RSA-SHA256', Buffer.from(payload), privateKey).toString('base64url');
  const pool = new Pool();
  const lookup = { async findArtistByClerkUserId(id: string) { return { id: 1, deleted: id === 'user_test' }; } };
  const app = createApp({} as never, {
    store: {} as never, configured: true, publishableKey,
    readers: { readUserId: req => getAuth(req as Request).userId, async readClerkProfile() { return {}; } },
  }, undefined, { store: new PostgresEditorStore(pool), lookup }, undefined, undefined, undefined,
  { storage: {} as never, lookup });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const response = await fetch('http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/pieces/example/fork',
      { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: '{}' });
    const body = await response.text();
    assert.equal(response.status, 410, 'signed-in deleted artist reaches the route refusal; body=' + body);
    assert.deepEqual(JSON.parse(body), { error: 'account_deleted' });
    for (const method of ['POST','DELETE']) {
      const surface = await fetch('http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/pieces/example/surface',
        {method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(method==='POST'?{body:'{}'}:{})});
      const detail=await surface.text();
      assert.equal(surface.status,410,'hosted surface '+method+' body='+detail);
      assert.deepEqual(JSON.parse(detail),{error:'account_deleted'});
    }
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await pool.end();
    if (previous.key === undefined) delete process.env.CLERK_JWT_KEY; else process.env.CLERK_JWT_KEY = previous.key;
    if (previous.secret === undefined) delete process.env.CLERK_SECRET_KEY; else process.env.CLERK_SECRET_KEY = previous.secret;
  }
});
