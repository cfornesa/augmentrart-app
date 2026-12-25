import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { createAdminRoutes } from '../src/server/features/admin/routes.js';
import type { AdminStore } from '../src/server/db/adminStore.js';
import { ROOM_LOOK_DEFAULTS, type RoomLook } from '../src/core/roomLook.js';

test('public look and owner-only validated saves', async () => {
  let look: RoomLook = ROOM_LOOK_DEFAULTS;
  const store = {
    async getRoomLook() { return look; },
    async saveRoomLook(value: RoomLook) { look = value; },
  } as unknown as AdminStore;
  const app = express(); app.use(express.json());
  app.use('/api', createAdminRoutes(store, {
    adminUserId: 'owner', readUserId: request => (request as express.Request).headers.authorization ?? null,
  }));
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api';
  const save = (body: unknown, authorization: string) => fetch(base + '/admin/room-look', {
    method: 'PUT', headers: { authorization, 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  try {
    assert.deepEqual(await (await fetch(base + '/platform-room-look')).json(), { look });
    const next = { wall: '#ffffff', floor: '#123456', ceiling: '#000000', frame: 'slim' };
    assert.equal((await save(next, 'other')).status, 403);
    assert.equal((await save({ ...next, wall: 'red; color: black' }, 'owner')).status, 400);
    assert.equal((await save(next, 'owner')).status, 200);
    assert.deepEqual(await (await fetch(base + '/platform-room-look')).json(), { look: next });
  } finally { server.close(); await once(server, 'close'); }
});
