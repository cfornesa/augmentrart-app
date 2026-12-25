import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { addFileAccess } from '../src/core/fileAccess.js';
import { inlinePieceMedia, referencedFileIds } from '../src/core/pieceDownload.js';
import { createApp } from '../src/server/app.js';
import type { Store } from '../src/server/db/store.js';

test('preview and download share app-relative file matching', () => {
  const own = 'a'.repeat(32);
  const other = 'b'.repeat(32);
  const foreign = [`https://elsewhere.test/files/${own}`, `//elsewhere.test/files/${own}`, `//files/${own}`, `/files/${other}`].join(' ');
  const code = `<img src="/files/${own}"> ${foreign}`;
  assert.equal(addFileAccess(code, { [own]: 'token' }), `<img src="/files/${own}?access=token"> ${foreign}`);
  const parts = { htmlCode: code, cssCode: '', generatedCode: '' };
  assert.deepEqual([...referencedFileIds(parts)], [own, other]);
  assert.equal(inlinePieceMedia(parts, new Map([[own, { contentType: 'image/png', base64: 'QUJD' }]])).htmlCode,
    `<img src="data:image/png;base64,QUJD"> ${foreign}`);
});

test('foreign URL contexts never receive file tokens or inline media', () => {
  const id = 'a'.repeat(32);
  for (const url of [
    `https://elsewhere.test/files/${id}`,
    `https://elsewhere.test/a=/files/${id}`,
    `https://elsewhere.test/?x=/files/${id}`,
    `https://elsewhere.test/?a=1&x=/files/${id}`,
    `https://elsewhere.test/?a=1;x=/files/${id}`,
    `https://elsewhere.test/#/files/${id}`,
    `https://elsewhere.test/?x=(/files/${id})`,
    `//elsewhere.test/?x=/files/${id}`,
  ]) {
    const htmlCode = `<img src="${url}">`;
    const parts = { htmlCode, cssCode: '', generatedCode: '' };
    assert.equal(addFileAccess(htmlCode, { [id]: 'token' }), htmlCode);
    assert.deepEqual([...referencedFileIds(parts)], []);
    assert.equal(inlinePieceMedia(parts, new Map([[id, { contentType: 'image/png', base64: 'QUJD' }]])).htmlCode, htmlCode);
  }
});

test('legitimate file values retain preview and download handling', () => {
  const id = 'a'.repeat(32);
  for (const [prefix, suffix, query] of [
    ['<img src="', '">', ''], ['<img src=', '>', ''],
    ['background:url("', '")', ''], ['background:url(', ')', ''],
    ['const image = \'', "\';", ''], ['<img src="', '">', '?download=1'],
  ]) {
    const address = `/files/${id}${query}`;
    const htmlCode = `${prefix}${address}${suffix}`;
    const parts = { htmlCode, cssCode: '', generatedCode: '' };
    assert.equal(addFileAccess(htmlCode, { [id]: 'token' }), `${prefix}${address}${query ? '&' : '?'}access=token${suffix}`);
    assert.deepEqual([...referencedFileIds(parts)], [id]);
    assert.equal(inlinePieceMedia(parts, new Map([[id, { contentType: 'image/png', base64: 'QUJD' }]])).htmlCode,
      `${prefix}data:image/png;base64,QUJD${suffix}`);
  }
});

test('malformed API JSON gets a safe JSON error and response headers', async () => {
  const server = createApp({} as Store).listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const response = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/example`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"broken":',
    });
    assert.equal(response.status, 400);
    assert.match(response.headers.get('content-type') ?? '', /application\/json/);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-powered-by'), null);
    assert.deepEqual(await response.json(), { error: 'invalid_json' });
  } finally { server.close(); }
});
