import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import type { ArtistPage, PieceList, PieceListItem, PiecePage, Store } from '../src/server/db/store.js';
import { createApp } from '../src/server/app.js';

const pieces: PiecePage[] = [
  {
    slug: 'blue-world', title: 'Blue World', description: 'A blue place',
    artist: { slug: 'ada', name: 'Ada' },
    version: { versionNumber: 3, htmlCode: '<main>Blue</main>', cssCode: 'main { color: blue; }', generatedCode: 'window.ready = true;' },
  },
  {
    slug: 'green-world', title: 'Green World', description: 'A green place',
    artist: { slug: 'ada', name: 'Ada' },
    version: { versionNumber: 1, htmlCode: '<main>Green</main>', cssCode: '', generatedCode: '' },
  },
  {
    slug: 'red-world', title: 'Red World', description: 'A red place',
    artist: { slug: 'bea', name: 'Bea' },
    version: { versionNumber: 1, htmlCode: '<main>Red</main>', cssCode: '', generatedCode: '' },
  },
];

const privateSlugs = new Set(['draft-world', 'archived-world']);

function listItem(piece: PiecePage): PieceListItem {
  return {
    slug: piece.slug, title: piece.title, description: piece.description,
    artist: piece.artist, updatedAt: '2026-01-01T00:00:00.000Z', thumbnailUrl: null,
  };
}

let artistPhotoUrl: string | null = null;
let artistAccent: string | null = null;
const store: Store = {
  async listPublicPieces(limit, offset): Promise<PieceList> {
    return { pieces: pieces.slice(offset, offset + limit).map(listItem), total: pieces.length };
  },
  async getPublicPieceBySlug(slug): Promise<PiecePage | null> {
    return pieces.find((piece) => piece.slug === slug) ?? null;
  },
  async getArtistWithPublicPieces(slug): Promise<ArtistPage | null> {
    const artistPieces = pieces.filter((piece) => piece.artist.slug === slug);
    if (!artistPieces.length) return null;
    return {
      artist: { ...artistPieces[0]!.artist, bio: 'Creates small worlds.', photoUrl: artistPhotoUrl, accent: artistAccent },
      pieces: artistPieces.map(listItem),
    };
  },
};

async function withServer(run: (baseUrl: string) => Promise<void>) {
  const server = createApp(store).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    server.close();
    await once(server, 'close');
  }
}

test('GET /api/pieces returns the newest public list and paging metadata', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/pieces?limit=2&offset=1`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      pieces: [listItem(pieces[1]!), listItem(pieces[2]!)], total: 3, limit: 2, offset: 1,
    });
  });
});

test('GET /api/pieces defaults and caps limit and falls back for invalid paging values', async () => {
  await withServer(async (baseUrl) => {
    const defaults = await (await fetch(`${baseUrl}/api/pieces`)).json() as { limit: number; offset: number };
    assert.deepEqual([defaults.limit, defaults.offset], [24, 0]);

    const capped = await (await fetch(`${baseUrl}/api/pieces?limit=1000&offset=-2`)).json() as { limit: number; offset: number };
    assert.deepEqual([capped.limit, capped.offset], [100, 0]);

    const invalid = await (await fetch(`${baseUrl}/api/pieces?limit=1.5&offset=wat`)).json() as { limit: number; offset: number };
    assert.deepEqual([invalid.limit, invalid.offset], [24, 0]);
  });
});

test('GET /api/pieces/:slug returns the piece page shape', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/pieces/blue-world`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { piece: pieces[0] });
  });
});

test('GET /api/pieces/:slug/render builds HTML with the sandbox policy', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/pieces/blue-world/render`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-security-policy'), 'sandbox allow-scripts');
    const html = await response.text();
    assert.match(html, /<main>Blue<\/main>/);
    assert.match(html, /window\.ready = true;/);
  });
});

test('GET /api/artists/:slug returns artist data and only public pieces', async () => {
  await withServer(async (baseUrl) => {
    artistPhotoUrl = null;
    artistAccent = null;
    const response = await fetch(`${baseUrl}/api/artists/ada`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      artist: { slug: 'ada', name: 'Ada', bio: 'Creates small worlds.', photoUrl: null, accent: null },
      pieces: [listItem(pieces[0]!), listItem(pieces[1]!)],
    });
    artistPhotoUrl = 'https://img.test/public.png';
    const visible = await (await fetch(`${baseUrl}/api/artists/ada`)).json() as { artist: { photoUrl: string | null } };
    assert.equal(visible.artist.photoUrl, artistPhotoUrl);
    artistAccent = 'coral';
    const accented = await (await fetch(`${baseUrl}/api/artists/ada`)).json() as { artist: { accent: string | null } };
    assert.equal(accented.artist.accent, 'coral');
    artistPhotoUrl = null;
    const withdrawn = await (await fetch(`${baseUrl}/api/artists/ada`)).json() as { artist: { photoUrl: string | null } };
    assert.equal(withdrawn.artist.photoUrl, null);
  });
});

test('piece and render routes hide drafts, archived pieces, and unknown slugs', async () => {
  await withServer(async (baseUrl) => {
    for (const slug of [...privateSlugs, 'missing-world']) {
      for (const suffix of ['', '/render']) {
        const response = await fetch(`${baseUrl}/api/pieces/${slug}${suffix}`);
        assert.equal(response.status, 404);
        assert.deepEqual(await response.json(), { error: 'not_found' });
      }
    }
  });
});

test('artist route returns 404 for an unknown artist', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/artists/missing-artist`);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: 'not_found' });
  });
});
