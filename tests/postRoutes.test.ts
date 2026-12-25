import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { createPostRoutes } from '../src/server/features/posts/routes.js';
import type { Post, PostStore } from '../src/server/db/postStore.js';
test('writing routes hide other owners and validate saves', async () => {
  const post: Post = {slug:'one',title:'T',body:'B',pieceSlug:null,status:'draft',versionId:1,artistSlug:'artist',updatedAt:new Date(0)};
  const store: PostStore = {
    async list() { return [post]; }, async read(id) { return id === 1 ? post : null; },
    async create() { return post; }, async change(_id,_slug,version) { return version === 1 ? post : 'stale'; },
    async remove(id) { return id === 1; },
  };
  const app = express(); app.use(express.json());
  app.use('/api',createPostRoutes(store,{configured:true,
    readUserId: req => (req as express.Request).headers.authorization ?? null,
    lookup:{async findArtistByClerkUserId(id) { return id === 'one' ? {id:1} as never : id === 'two' ? {id:2} as never : null; }},
  }));
  const server = app.listen(0, '127.0.0.1'); await once(server,'listening');
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api';
  const request = (path:string, method='GET', body?:unknown, user='one') => fetch(base+path,{method,
    headers:{authorization:user,'content-type':'application/json'}, ...(body === undefined || method === 'GET' ? {} : {body:JSON.stringify(body)})});
  try {
    assert.equal((await request('/posts/one')).status,404);
    for (const [path,method] of [['/writing/posts/one','GET'],['/writing/posts/one','DELETE'],['/writing/posts/one/versions','POST'],['/writing/posts/one/status','POST']])
      assert.equal((await request(path!,method!,{},'two')).status,404);
    assert.equal((await request('/writing/posts','POST',{title:'',body:'B'})).status,400);
    assert.equal((await request('/writing/posts/one/versions','POST',{title:'T',body:'B',versionId:2})).status,409);
    assert.equal((await request('/writing/posts/one/status','POST',{to:'published',versionId:1})).status,200);
  } finally { server.close(); await once(server,'close'); }
});
