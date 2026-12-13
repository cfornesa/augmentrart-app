import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import test from 'node:test';
import { AppFileStorage, createFileStorage } from '../src/server/storage/appStorage.js';
import { DiskFileStorage } from '../src/server/storage/diskStorage.js';
import { makeFileId, makeObjectName } from '../src/server/storage/fileStorage.js';

async function bytes(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}

test('folder storage writes and reads exact bytes, removes files, and reports missing objects', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'augmentrart-files-'));
  const storage = new DiskFileStorage(directory);
  const objectName = makeObjectName(12, makeFileId(), 'png');
  const contents = Buffer.from([0, 255, 12, 0, 128, 42]);
  try {
    await storage.put(objectName, contents);
    assert.deepEqual(await bytes(await storage.read(objectName)), contents);
    await storage.remove(objectName);
    await assert.rejects(storage.read(objectName));
  } finally {
    const { rm } = await import('node:fs/promises');
    await rm(directory, { recursive: true, force: true });
  }
});

test('file IDs and object names follow the storage format; adapters are lazy', () => {
  const id = makeFileId();
  assert.match(id, /^[a-f0-9]{32}$/);
  assert.equal(makeObjectName(4, id, 'jpg'), `uploads/4/${id}.jpg`);
  assert.doesNotThrow(() => new AppFileStorage());
  const before = process.env.FILE_STORE_DIR;
  delete process.env.FILE_STORE_DIR;
  try {
    assert.ok(createFileStorage() instanceof AppFileStorage);
    process.env.FILE_STORE_DIR = '/tmp/augmentrart-storage-test';
    assert.ok(createFileStorage() instanceof DiskFileStorage);
  } finally {
    if (before === undefined) delete process.env.FILE_STORE_DIR;
    else process.env.FILE_STORE_DIR = before;
  }
});
