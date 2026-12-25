import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import type { AdminArtist, AdminPiece, AdminStore } from '../src/server/db/adminStore.js';
import { createAdminRoutes } from '../src/server/features/admin/routes.js';

const artists: AdminArtist[] = [{ slug: 'artist-one', name: 'Artist One', deleted: false, directoryListed: true, pieceCount: 1 }];
const pieces: AdminPiece[] = [{ slug: 'piece-one', title: 'Piece One', artist: { slug: 'artist-one', name: 'Artist One', deleted: false }, status: 'draft', deleted: false }];
let deletedPost = false;
const adminPost = () => ({slug:'post-one',title:'Post',status:'published',deleted:deletedPost,artist:{slug:'artist-one',name:'Artist One',deleted:false}});
const store: AdminStore = {
  async getRoomLook() { throw new Error('unused'); }, async saveRoomLook() { throw new Error('unused'); },
  async listPosts() { return [adminPost()]; },
  async setPostDeleted(slug,deleted) { if (slug !== 'post-one') return null; deletedPost=deleted; return adminPost(); },
  async listArtists() { return artists; }, async listPieces() { return pieces; },
  async setArtistDeleted(slug, deleted) { return slug === 'artist-one' ? { ...artists[0]!, deleted } : null; },
  async setPieceDeleted(slug, deleted) { return slug === 'piece-one' ? { ...pieces[0]!, deleted } : null; },
};

async function withServer(adminUserId: string | undefined, run: (url: string) => Promise<void>) {
  const app = express(); app.use(express.json());
  app.use('/api', createAdminRoutes(store, {
    adminUserId,
    readUserId: (request) => (request as { headers?: Record<string, string> }).headers?.authorization === 'Bearer admin' ? 'admin-user' : (request as { headers?: Record<string, string> }).headers?.authorization === 'Bearer other' ? 'other-user' : null,
  }));
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  try { await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}`); }
  finally { server.close(); await once(server, 'close'); }
}

test('admin guard gives 503, 401, and 403 before allowing the configured user', async () => {
  await withServer(undefined, async (url) => {
    const response = await fetch(`${url}/api/admin/me`);
    assert.equal(response.status, 503); assert.deepEqual(await response.json(), { error: 'admin_not_configured' });
  });
  await withServer('admin-user', async (url) => {
    assert.equal((await fetch(`${url}/api/admin/me`)).status, 401);
    const other = await fetch(`${url}/api/admin/me`, { headers: { authorization: 'Bearer other' } });
    assert.equal(other.status, 403); assert.deepEqual(await other.json(), { error: 'forbidden' });
    const admin = await fetch(`${url}/api/admin/me`, { headers: { authorization: 'Bearer admin' } });
    assert.equal(admin.status, 200); assert.deepEqual(await admin.json(), { admin: true });
  });
});

test('admin routes return only approved fields, allow soft delete writes, and expose no other mutation route', async () => {
  await withServer('admin-user', async (url) => {
    const request = (path: string, method = 'GET', body?: unknown) => fetch(`${url}/api${path}`, {
      method, headers: { authorization: 'Bearer admin', 'content-type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    for (const [path, expected] of [
      ['/admin/artists', { artists }], ['/admin/pieces', { pieces }],
      ['/admin/artists/artist-one', { artist: { ...artists[0], deleted: true } }],
      ['/admin/pieces/piece-one', { piece: { ...pieces[0], deleted: true } }],
    ] as const) {
      const response = path.startsWith('/admin/artists/')
        ? await request(path, 'PATCH', { deleted: true })
        : path.startsWith('/admin/pieces/') ? await request(path, 'PATCH', { deleted: true }) : await request(path);
      const text = await response.text();
      assert.equal(response.status, 200); assert.deepEqual(JSON.parse(text), expected);
      assert.doesNotMatch(text, /clerk|@/i);
    }
    assert.equal((await request('/admin/pieces/piece-one', 'PATCH', { deleted: false, status: 'active' })).status, 400);
    for (const [path, method, body] of [
      ['/admin/pieces/piece-one/code', 'PATCH', { htmlCode: '<p>bad</p>' }],
      ['/admin/pieces/piece-one/status', 'PATCH', { status: 'active' }],
      ['/admin/artists/artist-one/bio', 'PATCH', { bio: 'bad' }],
      ['/admin/artists/artist-one/consent', 'PATCH', { directoryListed: true }],
    ] as const) assert.equal((await request(path, method, body)).status, 404);
  });
});

test('admin posts require admin and can be hidden and restored', async () => {
  await withServer('admin-user', async url => {
    const path = url + '/api/admin/posts';
    assert.equal((await fetch(path)).status,401);
    assert.equal((await fetch(path,{headers:{authorization:'Bearer other'}})).status,403);
    for (const deleted of [true,false]) {
      const r = await fetch(path+'/post-one',{method:'PATCH',headers:{authorization:'Bearer admin','content-type':'application/json'},body:JSON.stringify({deleted})});
      assert.equal(r.status,200);
      assert.equal((await r.json() as {post:{deleted:boolean}}).post.deleted,deleted);
    }
  });
});
