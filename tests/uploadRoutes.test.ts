import { Readable } from 'node:stream';
import { issueFileToken } from '../src/server/fileToken.js';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { MAX_UPLOAD_BYTES } from '../src/core/uploadRules.js';
import type { FileRecord, FileStore, NewFileRecord } from '../src/server/db/fileStore.js';
import type { OwnerArtist, OwnerLookup } from '../src/server/db/ownerLookup.js';
import { createFileRoutes, createUploadRoutes } from '../src/server/features/uploads/routes.js';
import type { FileStorage } from '../src/server/storage/fileStorage.js';
import { glbBytes, gltfBytes, jpegBytes, pngBytes, textBytes } from './fixtures/uploadBytes.js';

function makeFixture() {
  const artists = new Map<string, OwnerArtist>([['owner', { id: 1, deleted: false }], ['other', { id: 2, deleted: false }], ['gone', { id: 3, deleted: true }]]);
  const lookup: OwnerLookup = { async findArtistByClerkUserId(id) { return artists.get(id) ?? null; } };
  const records: FileRecord[] = [];
  const deletedIds = new Set<string>();
  const objects = new Map<string, Buffer>();
  const previous = new Map<string, Array<Pick<FileRecord, 'objectName' | 'contentType' | 'sizeBytes' | 'originalName'>>>();
  let failPut = false;
  let failInsert = false;
  const store: FileStore = {
    async insert(file: NewFileRecord) {
      if (failInsert) throw new Error('insert failure');
      const record = { ...file, createdAt: new Date(0).toISOString() };
      records.push(record);
      return record;
    },
    async updateDetails(id, artistId, title, description, altText) {
      const record = records.find(file => file.id === id && file.artistId === artistId && !deletedIds.has(id));
      if (!record) return null;
      Object.assign(record, { title, description, altText, confirmedAt: new Date().toISOString() }); return record;
    },
    async hasDuplicate(artistId, name, size) { return records.some(file => file.artistId === artistId && file.originalName === name && file.sizeBytes === size && !deletedIds.has(file.id)); },
    async isThumbnail() { return false; },
    async replaceContent(id, artistId, content) {
      const record = records.find(file => file.id === id && file.artistId === artistId && !deletedIds.has(id));
      if (!record) return null;
      const stack = previous.get(id) ?? []; stack.push({ objectName: record.objectName, contentType: record.contentType, sizeBytes: record.sizeBytes, originalName: record.originalName }); previous.set(id, stack);
      Object.assign(record, content, { revision: (record.revision ?? 1) + 1 }); return record;
    },
    async restorePrevious(id, artistId) {
      const record = records.find(file => file.id === id && file.artistId === artistId && !deletedIds.has(id)); const stack = previous.get(id);
      if (!record || !stack?.length) return null;
      const content = stack.pop()!; stack.push({ objectName: record.objectName, contentType: record.contentType, sizeBytes: record.sizeBytes, originalName: record.originalName });
      Object.assign(record, content, { revision: (record.revision ?? 1) + 1 }); return record;
    },
    async listLibrary(artistId, query) {
      const files = records.filter(record => record.artistId === artistId && !deletedIds.has(record.id) &&
        (!query.ids || query.ids.includes(record.id)) && (!query.kind || record.role === query.kind || (query.kind === 'image,model' && record.role !== 'audio')) &&
        (!query.state || (record.role === 'audio' || record.confirmedAt ? 'ready' : 'draft') === query.state) &&
        (!query.q || [record.originalName, record.title, record.description, record.altText].some(value => value?.toLowerCase().includes(query.q!.toLowerCase()))));
      return { total: files.length, files: files.slice(query.offset ?? 0, (query.offset ?? 0) + (query.ids ? 100 : query.limit ?? 24)).map(record => ({ ...record, usedIn: [] })) };
    },
    async softDelete(id, artistId) {
      const record = records.find((file) => file.id === id && file.artistId === artistId && !deletedIds.has(file.id));
      if (!record) return false;
      deletedIds.add(record.id);
      return true;
    },
    async findLiveForLiveArtist(id) { return records.find(file => file.id === id && !deletedIds.has(id)) ?? null; },
    async findForServing(id) { const file = records.find(record => record.id === id && !deletedIds.has(id)); return file ? { file, isPublic: true } : null; },
  };
  const storage: FileStorage = {
    async put(name, bytes) { if (failPut) throw new Error('put failure'); objects.set(name, bytes); },
    async read(name) { const bytes = objects.get(name); if (!bytes) throw new Error('missing object'); return Readable.from([bytes]); },
    async remove(name) { objects.delete(name); },
  };
  const app = express();
  app.use('/api', createUploadRoutes(store, storage, {
    lookup, configured: true,
    readUserId: (request) => {
      const auth = (request as { headers?: Record<string, string> }).headers?.authorization;
      return auth?.startsWith('Bearer ') ? auth.slice(7) : null;
    },
  }));
  app.use((error: unknown, _request: express.Request, response: express.Response, next: express.NextFunction) => {
    if (error && typeof error === 'object' && 'type' in error && error.type === 'entity.too.large') return response.status(413).json({ error: 'too_large' });
    next(error);
  });
  return { app, records, objects, store, storage, set failPut(value: boolean) { failPut = value; }, set failInsert(value: boolean) { failInsert = value; } };
}

async function withServer(run: (url: string, fixture: ReturnType<typeof makeFixture>) => Promise<void>) {
  const fixture = makeFixture();
  const server = fixture.app.listen(0, '127.0.0.1'); await once(server, 'listening');
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try { await run(url, fixture); } finally { server.close(); await once(server, 'close'); }
}

test('uploads accepted types, records byte-derived types, and lists only the artist’s live files', async () => {
  await withServer(async (url, fixture) => {
    const upload = async (bytes: Buffer, role: string, name: string, token = 'owner') => fetch(`${url}/api/uploads?role=${role}&name=${encodeURIComponent(name)}`, {
      method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/octet-stream' }, body: new Uint8Array(bytes),
    });
    for (const [bytes, role, name, contentType] of [
      [pngBytes(), 'image', 'misnamed.glb', 'image/png'],
      [jpegBytes(), 'image', 'photo.jpg', 'image/jpeg'],
      [glbBytes(), 'model', 'model.bin', 'model/gltf-binary'],
      [gltfBytes({ asset: { version: '2.0' }, buffers: [{ uri: 'data:application/octet-stream;base64,AA==' }] }), 'model', 'model.gltf', 'model/gltf+json'],
    ] as const) {
      const response = await upload(bytes, role, name);
      assert.equal(response.status, 201);
      const body = await response.json() as { file: { name: string; contentType: string } };
      assert.equal(body.file.contentType, contentType);
      assert.equal(body.file.name, name.trim());
    }
    assert.equal((await upload(textBytes(), 'image', 'text.png')).status, 415);
    const mismatch = await upload(pngBytes(), 'model', 'wrong-role.png');
    assert.equal(mismatch.status, 415);
    assert.deepEqual(await mismatch.json(), { error: 'role_mismatch' });
    assert.equal(fixture.records.length, 4);
    assert.equal(fixture.objects.size, 4);
    assert.equal((await (await fetch(`${url}/api/uploads`, { headers: { authorization: 'Bearer other' } })).json() as { files: FileRecord[] }).files.length, 0);
    const ownFiles = await (await fetch(`${url}/api/uploads`, { headers: { authorization: 'Bearer owner' } })).json() as { files: Array<{ id: string; name: string; role: string; contentType: string; sizeBytes: number; createdAt: string; usedIn: unknown[] }>; maxBytes: number };
    assert.equal(ownFiles.files.length, 4);
    assert.equal(ownFiles.maxBytes, MAX_UPLOAD_BYTES);
    assert.equal('objectName' in ownFiles.files[0]!, false);
    assert.deepEqual(ownFiles.files[0]!.usedIn, []);
  });
});

test('duplicate uploads warn, while again=1 accepts them', async () => {
  await withServer(async (url, fixture) => {
    const upload = () => fetch(`${url}/api/uploads?role=image&name=same.png`, { method: 'POST', headers: { authorization: 'Bearer owner', 'content-type': 'application/octet-stream' }, body: new Uint8Array(pngBytes()) });
    assert.equal((await upload()).status, 201);
    const duplicate = await upload(); assert.equal(duplicate.status, 409); assert.deepEqual(await duplicate.json(), { error: 'possible_duplicate' });
    const accepted = await fetch(`${url}/api/uploads?role=image&name=same.png&again=1`, { method: 'POST', headers: { authorization: 'Bearer owner', 'content-type': 'application/octet-stream' }, body: new Uint8Array(pngBytes()) });
    assert.equal(accepted.status, 201); assert.equal(fixture.records.length, 2);
  });
});

test('details and replace are owner scoped, and restore swaps revisions without deleting stored objects', async () => {
  await withServer(async (url, fixture) => {
    const headers = { authorization: 'Bearer owner', 'content-type': 'application/octet-stream' };
    const upload = await fetch(`${url}/api/uploads?role=image&name=old.png`, { method: 'POST', headers, body: new Uint8Array(pngBytes()) });
    const { file } = await upload.json() as { file: { id: string } };
    const details = (token: string, data: unknown) => fetch(`${url}/api/uploads/${file.id}/details`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(data) });
    assert.equal((await details('other', { title: 'Title', description: '', altText: 'A picture' })).status, 404);
    assert.equal((await details('owner', { title: 'Title', description: 'Searchable detail', altText: 'A picture' })).status, 200);
    const mismatch = await fetch(`${url}/api/uploads/${file.id}/content`, { method: 'PUT', headers, body: new Uint8Array(glbBytes()) });
    assert.equal(mismatch.status, 415); assert.equal(fixture.objects.size, 1);
    fixture.app.use(createFileRoutes(fixture.store, fixture.storage));
    const fileUrl = `${url}/files/${file.id}`;
    const oldBytes = await (await fetch(fileUrl)).arrayBuffer();
    fixture.failPut = true;
    const failed = await fetch(`${url}/api/uploads/${file.id}/content`, { method: 'PUT', headers, body: new Uint8Array(jpegBytes()) });
    assert.equal(failed.status, 503); assert.equal(fixture.records[0]?.contentType, 'image/png');
    assert.deepEqual(Buffer.from(await (await fetch(fileUrl)).arrayBuffer()), Buffer.from(oldBytes));
    fixture.failPut = false;
    const replaced = await fetch(`${url}/api/uploads/${file.id}/content?name=new.jpg`, { method: 'PUT', headers, body: new Uint8Array(jpegBytes()) });
    assert.equal(replaced.status, 200); assert.equal(fixture.records[0]?.contentType, 'image/jpeg');
    const stranger = await fetch(`${url}/api/uploads/${file.id}/restore`, { method: 'POST', headers: { authorization: 'Bearer other' } });
    assert.equal(stranger.status, 404);
    const restored = await fetch(`${url}/api/uploads/${file.id}/restore`, { method: 'POST', headers: { authorization: 'Bearer owner' } });
    assert.equal(restored.status, 200); assert.equal(fixture.records[0]?.contentType, 'image/png');
    const undone = await fetch(`${url}/api/uploads/${file.id}/restore`, { method: 'POST', headers: { authorization: 'Bearer owner' } });
    assert.equal(undone.status, 200); assert.equal(fixture.records[0]?.contentType, 'image/jpeg');
    assert.ok(fixture.objects.size >= 2);
  });
});

test('rejects external model references, SVG, malformed GLB, invalid roles and oversized files before storage', async () => {
  await withServer(async (url, fixture) => {
    const send = (bytes: Buffer, role = 'model') => fetch(`${url}/api/uploads?role=${role}`, { method: 'POST', headers: { authorization: 'Bearer owner', 'content-type': 'application/octet-stream' }, body: new Uint8Array(bytes) });
    assert.equal((await send(gltfBytes({ asset: { version: '2.0' }, buffers: [{ uri: 'mesh.bin' }] }))).status, 415);
    assert.deepEqual(await (await send(gltfBytes({ asset: { version: '2.0' }, buffers: [{ uri: 'mesh.bin' }] }))).json(), { error: 'model_not_single_file' });
    assert.equal((await send(textBytes(), 'image')).status, 415);
    assert.deepEqual(await (await send(pngBytes(), 'unknown')).json(), { error: 'invalid', field: 'role' });
    const truncated = glbBytes(); truncated.writeUInt32LE(truncated.length + 4, 8);
    assert.deepEqual(await (await send(truncated)).json(), { error: 'wrong_type' });
    const tooLarge = await fetch(`${url}/api/uploads?role=image`, { method: 'POST', headers: { authorization: 'Bearer owner', 'content-type': 'application/octet-stream' }, body: new Uint8Array(pngBytes(MAX_UPLOAD_BYTES + 1)) });
    assert.equal(tooLarge.status, 413); assert.deepEqual(await tooLarge.json(), { error: 'too_large' });
    const exact = await fetch(`${url}/api/uploads?role=image`, { method: 'POST', headers: { authorization: 'Bearer owner', 'content-type': 'application/octet-stream' }, body: new Uint8Array(pngBytes(MAX_UPLOAD_BYTES)) });
    assert.equal(exact.status, 201);
    assert.equal(fixture.records.length, 1);
    assert.equal(fixture.objects.size, 1);
  });
});

test('guards before upload storage and cleans up storage when persistence fails', async () => {
  await withServer(async (url, fixture) => {
    const body = pngBytes();
    const post = (authorization?: string) => fetch(`${url}/api/uploads?role=image`, {
      method: 'POST', headers: { ...(authorization ? { authorization } : {}), 'content-type': 'application/octet-stream' }, body: new Uint8Array(body),
    });
    assert.deepEqual(await (await post()).json(), { error: 'unauthorized' });
    assert.equal(fixture.records.length, 0); assert.equal(fixture.objects.size, 0);
    assert.deepEqual(await (await post('Bearer missing')).json(), { error: 'no_artist' });
    assert.deepEqual(await (await post('Bearer gone')).json(), { error: 'account_deleted' });
    fixture.failPut = true;
    assert.equal((await post('Bearer owner')).status, 503);
    assert.equal(fixture.records.length, 0); assert.equal(fixture.objects.size, 0);
    fixture.failPut = false; fixture.failInsert = true;
    assert.equal((await post('Bearer owner')).status, 500);
    assert.equal(fixture.records.length, 0); assert.equal(fixture.objects.size, 0);
  });
});

test('missing auth or storage configuration returns the named unavailable error', async () => {
  for (const configured of [false, true]) {
    const app = express();
    const lookup: OwnerLookup = { async findArtistByClerkUserId(id) { return id === 'owner' ? { id: 1, deleted: false } : null; } };
    app.use('/api', createUploadRoutes(undefined, undefined, { lookup, configured, readUserId: () => configured ? 'owner' : null }));
    const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const headers: Record<string, string> = configured ? { authorization: 'Bearer owner' } : {};
      const get = await fetch(`${url}/api/uploads`, { headers });
      assert.deepEqual(await get.json(), { error: configured ? 'storage_unavailable' : 'auth_not_configured' });
      if (configured) {
        const post = await fetch(`${url}/api/uploads?role=image`, { method: 'POST', headers: { ...headers, 'content-type': 'application/octet-stream' }, body: new Uint8Array(pngBytes()) });
        assert.deepEqual(await post.json(), { error: 'storage_unavailable' });
      }
    } finally { server.close(); await once(server, 'close'); }
  }
});

test('file delete is owner-only, soft, and requires sign-in', async () => {
  await withServer(async (url, fixture) => {
    const uploaded = await fetch(`${url}/api/uploads?role=image`, { method: 'POST', headers: { authorization: 'Bearer owner', 'content-type': 'application/octet-stream' }, body: new Uint8Array(pngBytes()) });
    const { file } = await uploaded.json() as { file: { id: string } };
    const address = `${url}/files/${file.id}`;
    assert.equal((await fetch(`${url}/api/uploads/${file.id}`, { method: 'DELETE' })).status, 401);
    assert.equal((await fetch(`${url}/api/uploads/${file.id}`, { method: 'DELETE', headers: { authorization: 'Bearer other' } })).status, 404);
    assert.equal(fixture.objects.size, 1);
    assert.equal((await fetch(`${url}/api/uploads/${file.id}`, { method: 'DELETE', headers: { authorization: 'Bearer owner' } })).status, 204);
    assert.equal((await fetch(address, { headers: { authorization: 'Bearer owner' } })).status, 404);
    assert.equal((await fetch(`${address}?access=${encodeURIComponent('1.invalid')}`)).status, 404);
    assert.equal((await fetch(`${url}/api/uploads/${file.id}`, { method: 'DELETE', headers: { authorization: 'Bearer owner' } })).status, 404);
    assert.equal(fixture.objects.size, 1);
  });
});


test('a private file requires a valid file-specific token and closes its stream', async () => {
  await withServer(async (url, fixture) => {
    const record = { id: 'a'.repeat(32), artistId: 1, objectName: 'private', role: 'image' as const,
      contentType: 'image/png' as const, sizeBytes: 3, originalName: 'private.png', createdAt: new Date(0).toISOString() };
    fixture.store.findForServing = async id => id === record.id ? { file: record, isPublic: false } : null;
    fixture.storage.read = async () => Readable.from([Buffer.from('abc')]);
    fixture.app.use(createFileRoutes(fixture.store, fixture.storage, 'test-secret'));
    const address = `${url}/files/${record.id}`;
    assert.equal((await fetch(address)).status, 404);
    assert.equal((await fetch(`${address}?access=${issueFileToken('b'.repeat(32), 'test-secret')}`)).status, 404);
    const response = await fetch(`${address}?access=${issueFileToken(record.id, 'test-secret')}`);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), 'abc');
  });
});

test('a disconnected client destroys the file stream', async () => {
  const { PassThrough } = await import('node:stream');
  const { get } = await import('node:http');
  await withServer(async (url, fixture) => {
    const source = new PassThrough();
    const record = { id: 'c'.repeat(32), artistId: 1, objectName: 'file', role: 'image' as const,
      contentType: 'image/png' as const, sizeBytes: 100, originalName: 'file.png', createdAt: new Date(0).toISOString() };
    fixture.store.findForServing = async () => ({ file: record, isPublic: true });
    fixture.storage.read = async () => source;
    fixture.app.use(createFileRoutes(fixture.store, fixture.storage));
    const closed = once(source, 'close');
    const received = new Promise<void>((resolve, reject) => {
      get(`${url}/files/${record.id}`, response => {
        response.once('data', () => { response.destroy(); resolve(); });
      }).on('error', reject);
    });
    source.write(Buffer.from('abc'));
    await received;
    await closed;
    assert.equal(source.destroyed, true);
  });
});

test('media uploads start as drafts and only the owner can confirm pictures and models', async () => {
  await withServer(async (url) => {
    const headers = { authorization: 'Bearer owner', 'content-type': 'application/octet-stream' };
    const upload = async (bytes: Buffer, role: string) => {
      const response = await fetch(`${url}/api/uploads?role=${role}`, { method: 'POST', headers, body: new Uint8Array(bytes) });
      assert.equal(response.status, 201);
      return (await response.json() as { file: { id: string; state: string; contentType: string } }).file;
    };
    const gif = await upload(Buffer.from('GIF89a'), 'image');
    const webp = await upload(Buffer.from('RIFF0000WEBPVP8X'), 'image');
    const audio = await upload(Buffer.from('RIFF0000WAVE'), 'audio');
    const model = await upload(glbBytes(), 'model');
    assert.equal(gif.state, 'draft'); assert.equal(webp.contentType, 'image/webp');
    assert.equal(audio.state, 'ready'); assert.equal(model.state, 'draft');
    const confirm = (id: string, token: string, title: string, altText: string) => fetch(`${url}/api/uploads/${id}/details`, {
      method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ title, description: '', altText }),
    });
    assert.equal((await confirm(gif.id, 'other', 'A', 'B')).status, 404);
    assert.equal((await confirm(audio.id, 'owner', 'A', 'B')).status, 400);
    assert.equal((await confirm(gif.id, 'owner', 'A', ' ')).status, 400);
    const ready = await confirm(gif.id, 'owner', 'First', 'A picture');
    assert.equal((await ready.json() as { file: { state: string } }).file.state, 'ready');
    const updated = await confirm(gif.id, 'owner', 'Second', 'A new description');
    assert.deepEqual((await updated.json() as { file: { title: string; altText: string } }).file.title, 'Second');
    const list = await (await fetch(`${url}/api/uploads`, { headers })).json() as { files: { id: string; title: string; altText: string }[] };
    assert.equal(list.files.find(file => file.id === gif.id)?.altText, 'A new description');
  });
});

test('library route validates inputs and returns the scoped page and count', async () => {
  await withServer(async (url, fixture) => {
    for (let n = 0; n < 26; n++) fixture.records.push({ id: n.toString(16).padStart(32, '0'), artistId: 1, objectName: `uploads/${n}`, role: 'audio', contentType: 'audio/mpeg', sizeBytes: 1, originalName: `sound-${n}`, createdAt: new Date(0).toISOString() });
    fixture.records.push({ id: 'f'.repeat(32), artistId: 2, objectName: 'other', role: 'audio', contentType: 'audio/mpeg', sizeBytes: 1, originalName: 'other', createdAt: new Date(0).toISOString() });
    const get = (query: string, token = 'owner') => fetch(`${url}/api/uploads?${query}`, { headers: { authorization: `Bearer ${token}` } });
    const page = await (await get('kind=audio&state=ready&sort=date&offset=24')).json() as { files: { name: string; state: string }[]; total: number };
    assert.equal(page.total, 26); assert.equal(page.files.length, 2); assert.equal(page.files[0]?.state, 'ready');
    assert.equal((await (await get('offset=100')).json() as { total: number }).total, 26);
    assert.equal((await (await get('q=other')).json() as { total: number }).total, 0);
    assert.equal((await (await get('offset=0', 'other')).json() as { total: number }).total, 1);
    const id = '0'.repeat(32), foreign = 'f'.repeat(32);
    const lookup = await (await get('ids=' + id + ',' + foreign)).json() as { files: { id: string }[]; total: number };
    assert.deepEqual(lookup.files.map(file => file.id), [id]); assert.equal(lookup.total, 1);
    const audio = await (await get('kind=audio&limit=100')).json() as { files: unknown[]; total: number };
    assert.equal(audio.files.length, 26); assert.equal(audio.total, 26);
    for (const query of ['kind=video', 'state=unknown', 'sort=bad', 'offset=-1', 'offset=1.5', 'offset=1&offset=2', 'ids=bad', 'ids=' + Array(101).fill(id).join(','), 'kind=image&limit=100', `q=${'x'.repeat(121)}`, 'unexpected=yes']) assert.equal((await get(query)).status, 400, query);
  });
});

test('failed replacements remove the newly stored object', async () => {
  await withServer(async (url, fixture) => {
    const headers = { authorization: 'Bearer owner', 'content-type': 'application/octet-stream' };
    const upload = await fetch(url + '/api/uploads?role=image&name=picture.png', {
      method: 'POST', headers, body: new Uint8Array(pngBytes()),
    });
    const id = (await upload.json() as { file: { id: string } }).file.id;
    fixture.store.replaceContent = async () => { throw new Error('database failure'); };
    const replace = () => fetch(url + '/api/uploads/' + id + '/content', {
      method: 'PUT', headers, body: new Uint8Array(pngBytes()),
    });
    assert.equal((await replace()).status, 500);
    assert.equal(fixture.objects.size, 1);
    fixture.store.replaceContent = async () => null;
    assert.equal((await replace()).status, 404);
    assert.equal(fixture.objects.size, 1);
  });
});
