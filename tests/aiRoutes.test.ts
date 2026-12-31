import { VersionCodeLimitError } from '../src/server/db/editorStore.js';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { createAiGenerator } from '../src/server/ai/generate.js';
import { CLICK_REPAIR_PROMPT } from '../src/core/aiInstructions.js';
import { blueHourGarden } from './fixtures/blueHourGarden.js';
import { AI_LIMITS, type AiCreateAnswer, type AiEditAnswer, type AiPieceCode } from '../src/core/aiRules.js';
import { createAiRoutes } from '../src/server/features/ai/routes.js';
import type { AiGenerator, AiResult } from '../src/server/ai/generate.js';
import type { AiStore, Reservation } from '../src/server/db/aiStore.js';
import type { OwnerArtist, OwnerLookup } from '../src/server/db/ownerLookup.js';
import type { WorkspaceStore } from '../src/server/db/workspaceStore.js';
import type { EditorStore, EditorView } from '../src/server/db/editorStore.js';

const answer: AiCreateAnswer = { title: 'Generated World', htmlCode: '<main>Hi</main>', cssCode: 'main { color: red }', generatedCode: 'document.body.dataset.ready = "yes";' };
type Outcome = { status: number; error: string };

function fixture(options: { configured?: boolean; result?: AiResult<AiCreateAnswer>; editResult?: AiResult<AiEditAnswer>; reservation?: Reservation } = {}) {
  const artists = new Map<string, OwnerArtist>([
    ['user-1', { id: 1, deleted: false }], ['deleted', { id: 2, deleted: true }],
  ]);
  const lookup: OwnerLookup = { async findArtistByClerkUserId(id) { return artists.get(id) ?? null; } };
  const saved: Array<{ artistId: number; title: string; templateId?: string; content?: Parameters<WorkspaceStore['createDraft']>[3] }> = [];
  const editSaves: Array<{ artistId: number; slug: string; baseVersionId: number; code: AiPieceCode; provenance?: Parameters<EditorStore['save']>[4] }> = [];
  const view: EditorView = {
    piece: { slug: 'my-world', title: 'My World', status: 'active' },
    version: { id: 7, versionNumber: 2, htmlCode: '<main>Hi</main>', cssCode: 'main { color: red }', generatedCode: 'document.body.dataset.ready = "yes";' },
    versions: [{ id: 7, versionNumber: 2, parentVersionId: 6, createdAt: '2026-01-01T00:00:00.000Z' }],
  };
  const finished: Array<{ id: number; status: string; error?: string }> = [];
  const editorStore: EditorStore = {
    async read(artistId, slug) { return artistId === 1 && slug !== 'other' && slug !== 'deleted' ? view : null; },
    async rename() { return null; },
    async save(artistId, slug, baseVersionId, code, provenance) {
      editSaves.push({ artistId, slug, baseVersionId, code, provenance });
      if (provenance?.completedRun) finished.push({ id: provenance.completedRun.id, status: 'done', error: undefined });
      return { ...view, version: { ...code, id: 8, versionNumber: 3 } };
    },
    async undo() { return 'not_found'; }, async restore() { return 'not_found'; }, async softDeleteVersion() { return false; },
  };
  const workspaceStore: WorkspaceStore = {
    async listOwnPieces() { return []; },
    async createDraft(artistId, title, templateId, content) {
      saved.push({ artistId, title, templateId, content });
      if (content?.provenance?.completedRun) finished.push({ id: content.provenance.completedRun.id, status: 'done', error: undefined });
      return { slug: 'generated-world' };
    },
    async softDeleteOwnPiece() { return false; },
  };
  let reservations = 0;
  const aiStore: AiStore = {
    async reserve(_artistId, _kind, _model) { reservations++; return options.reservation ?? { ok: true, id: 1 }; },
    async finish(id, status, error) { finished.push({ id, status, error }); },
    async remaining() { return { artist: AI_LIMITS.dailyPerArtist, app: AI_LIMITS.dailyApp }; },
  };
  let lastImage: import('../src/core/aiRules.js').ReferenceImage | undefined;
  let createCalls = 0;
  let editCalls = 0;
  const generator: AiGenerator = {
    async create(_prompt, _media, image) { lastImage = image; createCalls++; return options.result ?? { ok: true, value: answer, inputTokens: 12, outputTokens: 34 }; },
    async edit(_piece, _target, _prompt, _media, image) { lastImage = image; editCalls++; return options.editResult ?? { ok: true, value: { edits: [{ field: 'htmlCode', find: 'Hi', replace: 'Hello' }] }, inputTokens: 12, outputTokens: 34 }; },
  };
  return { lookup, workspaceStore, editorStore, saved, editSaves, aiStore, finished, generator, get lastImage() { return lastImage; }, get reservations() { return reservations; }, get createCalls() { return createCalls; }, get editCalls() { return editCalls; }, configured: options.configured ?? true };
}

async function withServer(run: (url: string, data: ReturnType<typeof fixture>) => Promise<void>, options: Parameters<typeof fixture>[0] = {}, authConfigured = true) {
  const data = fixture(options);
  const app = express();
  app.use(express.json({ limit: '3mb' }));
  app.use('/api', createAiRoutes({
    readers: {
      configured: authConfigured,
      lookup: data.lookup,
      readUserId(request) {
        const authorization = (request as { headers?: Record<string, string> }).headers?.authorization;
        return authorization === 'Bearer user-1' ? 'user-1' : authorization === 'Bearer deleted' ? 'deleted' : authorization === 'Bearer no-artist' ? 'missing' : null;
      },
    },
    aiStore: data.aiStore,
    workspaceStore: data.workspaceStore,
    editorStore: data.editorStore,
    generator: data.generator,
    provider: 'mistral',
    model: 'mistral-small-latest',
    configured: data.configured,
    stub: false,
  }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  try { await run(`http://127.0.0.1:${port}`, data); }
  finally { server.close(); await once(server, 'close'); }
}

async function post(url: string, body: unknown = { prompt: 'A bright, moving world' }, authorization = 'Bearer user-1') {
  return fetch(`${url}/api/ai/pieces`, {
    method: 'POST',
    headers: { authorization, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function postEdit(url: string, slug = 'my-world', body: unknown = { baseVersionId: 7, target: 'html', prompt: 'Say hello' }) {
  return fetch(`${url}/api/ai/pieces/${slug}/edits`, { method: 'POST', headers: { authorization: 'Bearer user-1', 'content-type': 'application/json' }, body: JSON.stringify(body) });
}

test('AI status and create guard return the identity error shapes', async () => {
  await withServer(async (url) => {
    for (const [authorization, status, error] of [
      ['', 401, 'unauthorized'], ['Bearer no-artist', 404, 'no_artist'], ['Bearer deleted', 410, 'account_deleted'],
    ] as const) {
      const headers: Record<string, string> = authorization ? { authorization } : {};
      const response = await fetch(`${url}/api/ai/status`, { headers });
      assert.equal(response.status, status);
      assert.deepEqual(await response.json(), { error });
      const createResponse = await post(url, { prompt: 'A bright world' }, authorization);
      assert.equal(createResponse.status, status);
      assert.deepEqual(await createResponse.json(), { error });
    }
  });
  await withServer(async (url) => {
    const response = await post(url);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'auth_not_configured' });
  }, {}, false);
});

test('status reports AI availability and remaining artist runs', async () => {
  await withServer(async (url) => {
    const response = await fetch(`${url}/api/ai/status`, { headers: { authorization: 'Bearer user-1' } });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { configured: true, stub: false, remainingToday: AI_LIMITS.dailyPerArtist });
  });
  await withServer(async (url) => {
    const response = await fetch(`${url}/api/ai/status`, { headers: { authorization: 'Bearer user-1' } });
    assert.deepEqual(await response.json(), { configured: false, stub: false, remainingToday: AI_LIMITS.dailyPerArtist });
  }, { configured: false });
});

test('creation saves one draft with version provenance and completes the run', async () => {
  await withServer(async (url, data) => {
    const response = await post(url);
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { piece: { slug: 'generated-world' } });
    assert.equal(data.saved.length, 1);
    assert.equal(data.saved[0]!.artistId, 1);
    assert.equal(data.saved[0]!.title, 'Generated World');
    assert.deepEqual(data.saved[0]!.content, {
      code: { htmlCode: answer.htmlCode, cssCode: answer.cssCode, generatedCode: answer.generatedCode },
      provenance: { prompt: 'A bright, moving world', vendor: 'mistral', model: 'mistral-small-latest', completedRun: { id: 1, inputTokens: 12, outputTokens: 34 } },
    });
    assert.deepEqual(data.finished, [{ id: 1, status: 'done', error: undefined }]);
  });
});

test('prompt boundaries and missing AI configuration do no work', async () => {
  for (const prompt of ['', '  ', 'x'.repeat(AI_LIMITS.promptCharacters.max + 1), 4, null]) {
    await withServer(async (url, data) => {
      const response = await post(url, { prompt });
      assert.equal(response.status, 400);
      assert.deepEqual(await response.json(), { error: 'invalid', field: 'prompt' });
      assert.equal(data.createCalls, 0);
      assert.equal(data.saved.length, 0);
      assert.equal(data.finished.length, 0);
    });
  }
  await withServer(async (url, data) => {
    const response = await post(url);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'ai_not_configured' });
    assert.equal(data.createCalls, 0);
    assert.equal(data.finished.length, 0);
  }, { configured: false });
});

test('run reservation limits have their named errors and do not call the generator', async () => {
  for (const [reason, status, error] of [
    ['artist_in_flight', 409, 'run_in_progress'], ['daily_limit', 429, 'daily_limit'], ['app_limit', 429, 'app_limit'], ['app_busy', 429, 'busy'],
  ] as const) {
    await withServer(async (url, data) => {
      const response = await post(url);
      assert.equal(response.status, status);
      assert.deepEqual(await response.json(), { error });
      assert.equal(data.createCalls, 0);
      assert.equal(data.saved.length, 0);
      assert.equal(data.finished.length, 0);
    }, { reservation: { ok: false, reason } });
  }
});

test('refusal, cut-off, empty, malformed, oversized, provider failure and timeout save nothing', async () => {
  const cases: Array<{ result: AiResult<AiCreateAnswer>; status: number; error: string; runStatus: string }> = [
    { result: { ok: false, error: 'ai_refused', reachedProvider: true }, status: 422, error: 'ai_refused', runStatus: 'failed' },
    { result: { ok: false, error: 'ai_too_long', reachedProvider: true }, status: 502, error: 'ai_too_long', runStatus: 'failed' },
    { result: { ok: false, error: 'ai_empty', reachedProvider: true }, status: 502, error: 'ai_empty', runStatus: 'failed' },
    { result: { ok: false, error: 'ai_bad_output', reachedProvider: true }, status: 502, error: 'ai_bad_output', runStatus: 'failed' },
    { result: { ok: true, value: { ...answer, cssCode: 'x'.repeat(100_001) }, inputTokens: 1, outputTokens: 2 }, status: 502, error: 'ai_bad_output', runStatus: 'failed' },
    { result: { ok: false, error: 'ai_unavailable', reachedProvider: true }, status: 502, error: 'ai_unavailable', runStatus: 'failed' },
    { result: { ok: false, error: 'ai_timeout', reachedProvider: false }, status: 504, error: 'ai_timeout', runStatus: 'not_sent' },
  ];
  for (const item of cases) {
    await withServer(async (url, data) => {
      const response = await post(url);
      assert.equal(response.status, item.status);
      assert.deepEqual(await response.json(), { error: item.error });
      assert.equal(data.saved.length, 0);
      assert.deepEqual(data.finished, [{ id: 1, status: item.runStatus, error: item.result.ok ? 'ai_bad_output' : item.result.error }]);
    }, { result: item.result });
  }
});

test('edit route hides other artists and deleted pieces', async () => {
  for (const slug of ['other', 'deleted']) await withServer(async (url, data) => {
    const response = await postEdit(url, slug);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: 'not_found' });
    assert.equal(data.editCalls, 0);
  });
});

test('stale and oversized edits are refused before the provider call', async () => {
  await withServer(async (url, data) => {
    const response = await postEdit(url, 'my-world', { baseVersionId: 6, target: 'html', prompt: 'Say hello' });
    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), { error: 'stale' });
    assert.equal(data.editCalls, 0);
  });
  await withServer(async (url, data) => {
    // A second fixture store response models a piece at the edit limit.
    data.editorStore.read = async () => ({
      piece: { slug: 'my-world', title: 'My World', status: 'draft' },
      version: { id: 7, versionNumber: 2, htmlCode: 'x'.repeat(40001), cssCode: '', generatedCode: '' }, versions: [],
    });
    const response = await postEdit(url);
    assert.equal(response.status, 413);
    assert.deepEqual(await response.json(), { error: 'piece_too_large' });
    assert.equal(data.editCalls, 0);
  });
});

test('model refusal answers 422 and a successful edit saves one version with provenance', async () => {
  await withServer(async (url, data) => {
    const response = await postEdit(url);
    assert.equal(response.status, 422);
    assert.deepEqual(await response.json(), { error: 'ai_refused' });
    assert.equal(data.editSaves.length, 0);
  }, { editResult: { ok: false, error: 'ai_refused', reachedProvider: true } });
  await withServer(async (url, data) => {
    const response = await postEdit(url);
    assert.equal(response.status, 201);
    assert.equal(data.editSaves.length, 1);
    assert.deepEqual(data.editSaves[0], {
      artistId: 1, slug: 'my-world', baseVersionId: 7,
      code: { htmlCode: '<main>Hello</main>', cssCode: 'main { color: red }', generatedCode: 'document.body.dataset.ready = "yes";' },
      provenance: { prompt: 'Say hello', vendor: 'mistral', model: 'mistral-small-latest', completedRun: { id: 1, inputTokens: 12, outputTokens: 34 } },
    });
    assert.deepEqual(data.finished, [{ id: 1, status: 'done', error: undefined }]);
  });
});


test('artist create and edit reject 1001-character prompts', async () => {
  await withServer(async (url, data) => {
    for (const response of [await post(url, { prompt: 'x'.repeat(1001) }),
      await postEdit(url, 'my-world', { baseVersionId: 7, target: 'js', prompt: 'x'.repeat(1001) })]) {
      assert.equal(response.status, 400);
      assert.deepEqual(await response.json(), { error: 'invalid', field: 'prompt' });
    }
    assert.equal(data.createCalls + data.editCalls, 0);
  });
});

test('repair uses full internal instructions outside the artist prompt limit', async () => {
  await withServer(async (url, data) => {
    const generator = createAiGenerator({ stub: '1', apiKey: '' });
    data.generator.edit = generator.edit;
    data.editorStore.read = async () => ({
      piece: { slug: 'my-world', title: 'My World', status: 'draft' },
      version: { id: 7, versionNumber: 1, ...blueHourGarden }, versions: [],
    });
    assert.ok(CLICK_REPAIR_PROMPT.length > 1000);
    const response = await fetch(url + '/api/ai/pieces/my-world/repairs/click-placement', {
      method: 'POST', headers: { authorization: 'Bearer user-1', 'content-type': 'application/json' },
      body: JSON.stringify({ baseVersionId: 7 }),
    });
    assert.equal(response.status, 201);
    assert.equal(data.editSaves.length, 1);
    assert.equal(data.editSaves[0]!.provenance?.prompt, CLICK_REPAIR_PROMPT);
    assert.deepEqual(data.finished, [{ id: 1, status: 'done', error: undefined }]);
  });
});

test('repair rejects stale, other-owner and oversized pieces before calling AI', async () => {
  await withServer(async (url, data) => {
    const repair = (slug: string, baseVersionId: number) => fetch(url + '/api/ai/pieces/' + slug + '/repairs/click-placement', {
      method: 'POST', headers: { authorization: 'Bearer user-1', 'content-type': 'application/json' },
      body: JSON.stringify({ baseVersionId }),
    });
    assert.equal((await repair('other', 7)).status, 404);
    assert.equal((await repair('my-world', 6)).status, 409);
    data.editorStore.read = async () => ({
      piece: { slug: 'my-world', title: 'My World', status: 'draft' },
      version: { id: 7, versionNumber: 1, htmlCode: 'x'.repeat(40001), cssCode: '', generatedCode: '' }, versions: [],
    });
    assert.equal((await repair('my-world', 7)).status, 413);
    assert.equal(data.editCalls, 0);
    assert.equal(data.editSaves.length, 0);
  });
});

test('repair respects daily limits and refuses results without the helper', async () => {
  for (const options of [
    { reservation: { ok: false, reason: 'daily_limit' } as Reservation },
    { editResult: { ok: true, value: { edits: [{ field: 'generatedCode', find: '', replace: 'void 0;' }] }, inputTokens: 1, outputTokens: 1 } as AiResult<AiEditAnswer> },
  ]) await withServer(async (url, data) => {
    const response = await fetch(url + '/api/ai/pieces/my-world/repairs/click-placement', {
      method: 'POST', headers: { authorization: 'Bearer user-1', 'content-type': 'application/json' },
      body: JSON.stringify({ baseVersionId: 7 }),
    });
    assert.equal(response.status, options.reservation ? 429 : 422);
    assert.equal(data.editSaves.length, 0);
  }, options);
});

test('settings rejects changes outside the reserved element and pieces needing repair', async () => {
  await withServer(async (url, data) => {
    const response = await postEdit(url, 'my-world', { baseVersionId: 7, target: 'settings', prompt: 'Place at the top' });
    assert.equal(response.status, 422);
    assert.deepEqual(await response.json(), { error: 'needs_click_repair' });
    assert.equal(data.editSaves.length, 0);
  });
  await withServer(async (url, data) => {
    data.editorStore.read = async () => ({
      piece: { slug: 'my-world', title: 'My World', status: 'draft' },
      version: { id: 7, versionNumber: 1, ...blueHourGarden, generatedCode: 'window.augmentrartPoint(e, area);' }, versions: [],
    });
    const response = await postEdit(url, 'my-world', { baseVersionId: 7, target: 'settings', prompt: 'Place at the top' });
    assert.equal(response.status, 422);
    assert.deepEqual(await response.json(), { error: 'ai_no_change' });
    assert.equal(data.editSaves.length, 0);
  });
});

const setting = (value: string) => `<div id="augmentrart-settings" data-click-placement="${value}" hidden></div>`;

function setHtml(data: ReturnType<typeof fixture>, htmlCode: string) {
  data.editorStore.read = async () => ({
    piece: { slug: 'my-world', title: 'My World', status: 'draft' },
    version: { id: 7, versionNumber: 1, htmlCode, cssCode: '', generatedCode: '' }, versions: [],
  });
}

test('non Settings targets cannot change placement', async () => {
  for (const target of ['html', 'visual-object']) {
    await withServer(async (url, data) => {
      setHtml(data, setting('top'));
      const response = await postEdit(url, 'my-world', { baseVersionId: 7, target, prompt: 'Move to bottom' });
      assert.equal(response.status, 422);
      assert.deepEqual(await response.json(), { error: 'ai_no_change' });
      assert.equal(data.editSaves.length, 0);
      assert.equal(data.finished[0]?.error, 'ai_no_change');
    }, { editResult: { ok: true, value: { edits: [{ field: 'htmlCode', find: 'top', replace: 'bottom' }] }, inputTokens: 1, outputTokens: 1 } });
  }
});

test('ordinary edits preserve placement and save', async () => {
  await withServer(async (url, data) => {
    setHtml(data, '<main>Hi</main>' + setting('top'));
    assert.equal((await postEdit(url)).status, 201);
    assert.equal(data.editSaves[0]?.code.htmlCode, '<main>Hello</main>' + setting('top'));
  });
});

test('Settings target can change placement', async () => {
  await withServer(async (url, data) => {
    setHtml(data, setting('top'));
    data.editorStore.read = async () => ({
      piece: { slug: 'my-world', title: 'My World', status: 'draft' },
      version: { id: 7, versionNumber: 1, htmlCode: setting('top'), cssCode: '', generatedCode: 'augmentrartPoint()' }, versions: [],
    });
    const response = await postEdit(url, 'my-world', { baseVersionId: 7, target: 'settings', prompt: 'Place at bottom' });
    assert.equal(response.status, 201);
    assert.equal(data.editSaves[0]?.code.htmlCode, setting('bottom'));
  }, { editResult: { ok: true, value: { edits: [{ field: 'htmlCode', find: 'top', replace: 'bottom' }] }, inputTokens: 1, outputTokens: 1 } });
});

test('repair preserves valid placement and supplies the default when missing or invalid', async () => {
  for (const [html, expected] of [[setting('top'), setting('top')], ['<main>Hi</main>', '<main>Hi</main>' + setting('exact')], [setting('unknown'), setting('exact')]]) {
    await withServer(async (url, data) => {
      setHtml(data, html!);
      const response = await fetch(url + '/api/ai/pieces/my-world/repairs/click-placement', {
        method: 'POST', headers: { authorization: 'Bearer user-1', 'content-type': 'application/json' },
        body: JSON.stringify({ baseVersionId: 7 }),
      });
      assert.equal(response.status, 201);
      assert.equal(data.editSaves[0]?.code.htmlCode, expected);
    }, { editResult: { ok: true, value: { edits: [{ field: 'generatedCode', find: '', replace: 'augmentrartPoint()' }] }, inputTokens: 1, outputTokens: 1 } });
  }
});

test('saved AI create and edit finish through the write transaction', async () => {
  await withServer(async (url, data) => {
    const finishes: Array<{ id: number; status: string }> = [];
    data.aiStore.finish = async (id, status) => { finishes.push({ id, status }); throw new Error('injected finish failure'); };
    assert.equal((await post(url)).status, 201);
    assert.equal((await postEdit(url)).status, 201);
    assert.equal(data.saved.length, 1);
    assert.equal(data.editSaves.length, 1);
    assert.deepEqual(finishes, []);
    assert.equal(data.saved[0]?.content?.provenance?.completedRun?.id, 1);
    assert.equal(data.editSaves[0]?.provenance?.completedRun?.id, 1);
  });
});

test('failures after the provider answered retain usage for create and edit', async () => {
  await withServer(async (url, data) => {
    const finishes: unknown[][] = [];
    data.aiStore.finish = async (...args) => { finishes.push(args); };
    data.workspaceStore.createDraft = async () => { throw new Error('injected create failure'); };
    data.editorStore.save = async () => { throw new Error('injected save failure'); };
    assert.equal((await post(url)).status, 500);
    assert.equal((await postEdit(url)).status, 500);
    assert.deepEqual(finishes, [
      [1, 'failed', 'ai_unavailable', 12, 34],
      [1, 'failed', 'ai_unavailable', 12, 34],
    ]);
  });
});

test('a run that never reaches the provider is not_sent', async () => {
  await withServer(async (url, data) => {
    assert.equal((await post(url)).status, 503);
    assert.deepEqual(data.finished, [{ id: 1, status: 'not_sent', error: 'ai_not_configured' }]);
  }, { result: { ok: false, error: 'ai_not_configured', reachedProvider: false } });
});

test('non-Settings edits cannot change any registered control', async () => {
  const { PIECE_SETTINGS, writeSetting } = await import('../src/core/pieceRegistry.js');
  for (const item of PIECE_SETTINGS) {
    const before = writeSetting('<main>Hi</main>', 'exact');
    const after = writeSetting(before, item.values.find(value => value !== item.default)!, item.key);
    await withServer(async (url, data) => {
      setHtml(data, before);
      const response = await postEdit(url, 'my-world', { baseVersionId: 7, target: 'html', prompt: 'Change the layout' });
      assert.equal(response.status, 422);
      assert.equal(data.editSaves.length, 0);
    }, { editResult: { ok: true, value: { edits: [{ field: 'htmlCode', find: before, replace: after }] }, inputTokens: 1, outputTokens: 1 } });
  }
});

test('incompatible media edit is refused before reserving a run', async () => {
  await withServer(async (url, data) => {
    let reservations = 0;
    data.aiStore.reserve = async () => { reservations++; return { ok: true, id: 1 }; };
    const fileId = 'b'.repeat(32);
    const read = data.editorStore.read;
    data.editorStore.read = async (id, slug) => {
      const view = await read(id, slug);
      return view && { ...view, version: { ...view.version, mediaRefs: [{ fileId, intent: 'Planet', sortOrder: 0 }] } };
    };
    data.workspaceStore.resolveMedia = async (_id, refs) => refs.map(ref => ({ ...ref, title: 'Moon', altText: 'Round', role: 'model' }));
    const response = await postEdit(url);
    assert.equal(response.status, 422);
    assert.deepEqual(await response.json(), { error: 'media_incompatible', title: 'Moon', reason: 'piece_2d' });
    assert.equal(reservations, 0);
    assert.equal(data.editCalls, 0);
  });
});

test('a flat create answer with a model is rejected without saving', async () => {
  await withServer(async (url, data) => {
    const fileId = 'b'.repeat(32);
    data.workspaceStore.resolveMedia = async (_id, refs) => refs.map(ref => ({ ...ref, title: 'Moon', altText: 'Round', role: 'model' }));
    const response = await post(url, { prompt: 'A moon', mediaRefs: [{ fileId, intent: 'Planet' }] });
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: 'ai_bad_output' });
    assert.equal(data.saved.length, 0);
  });
});

const oldMediaPath = '/files/' + 'a'.repeat(32);
const newMediaPath = '/files/' + 'b'.repeat(32);
const audioSettings = (path: string) => '<div id="augmentrart-settings" data-click-placement="exact" data-recurring-audio="' + path + '" hidden></div>';

for (const [name, target, before, after] of [
  ['clear recurring audio', 'settings', audioSettings(oldMediaPath), audioSettings('')],
  ['swap recurring audio', 'settings', audioSettings(oldMediaPath), audioSettings(newMediaPath)],
  ['remove an unlisted picture', 'html', '<main>Art<img src="' + oldMediaPath + '"></main>', '<main>Art</main>'],
] as const) test('ordinary changes can ' + name, async () => {
  await withServer(async (url, data) => {
    setHtml(data, before);
    const response = await postEdit(url, 'my-world', { baseVersionId: 7, target, prompt: target === 'settings' ? 'Change recurring audio' : 'Remove the picture' });
    assert.equal(response.status, 201);
    assert.equal(data.editSaves[0]?.code.htmlCode, after);
    assert.deepEqual(data.finished, [{ id: 1, status: 'done', error: undefined }]);
  }, { editResult: { ok: true, value: { edits: [{ field: 'htmlCode', find: before, replace: after }] }, inputTokens: 1, outputTokens: 1 } });
});

test('ordinary changes protect listed addresses while allowing unlisted pictures to be removed', async () => {
  const listed = '/files/' + 'a'.repeat(32);
  const unlisted = '/files/' + 'b'.repeat(32);
  const before = '<main><img src="' + listed + '"><img src="' + unlisted + '"></main>';
  for (const [after, status] of [
    ['<main><img src="' + listed + '"></main>', 201],
    ['<main><img src="' + unlisted + '"></main>', 502],
  ] as const) await withServer(async (url, data) => {
    setHtml(data, before);
    const read = data.editorStore.read;
    data.editorStore.read = async (id, slug) => {
      const view = await read(id, slug);
      return view && { ...view, version: { ...view.version, mediaRefs: [{ fileId: 'a'.repeat(32), intent: 'Sky', sortOrder: 0 }] } };
    };
    data.workspaceStore.resolveMedia = async (_id, refs) => refs.map(ref => ({ ...ref, title: 'Cloud', altText: 'Cloud', role: 'image' }));
    const response = await postEdit(url);
    assert.equal(response.status, status);
    assert.equal(data.editSaves.length, status === 201 ? 1 : 0);
    assert.deepEqual(await response.json().then(body => status === 502 ? body : null), status === 502 ? { error: 'ai_bad_output' } : null);
    if (status === 502) assert.deepEqual(data.finished, [{ id: 1, status: 'failed', error: 'ai_bad_output' }]);
  }, { editResult: { ok: true, value: { edits: [{ field: 'htmlCode', find: before, replace: after }] }, inputTokens: 1, outputTokens: 1 } });
});

test('click repair refuses removal of any file address', async () => {
  const path = '/files/' + 'c'.repeat(32);
  const helper = 'window.augmentrartPoint(event, area);';
  const before = helper + ' const picture = "' + path + '";';
  await withServer(async (url, data) => {
    data.editorStore.read = async () => ({
      piece: { slug: 'my-world', title: 'My World', status: 'draft' },
      version: { id: 7, versionNumber: 1, htmlCode: '<main>Art</main>', cssCode: '', generatedCode: before }, versions: [],
    });
    const response = await fetch(url + '/api/ai/pieces/my-world/repairs/click-placement', {
      method: 'POST', headers: { authorization: 'Bearer user-1', 'content-type': 'application/json' },
      body: JSON.stringify({ baseVersionId: 7 }),
    });
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: 'ai_bad_output' });
    assert.equal(data.editSaves.length, 0);
    assert.deepEqual(data.finished, [{ id: 1, status: 'failed', error: 'ai_bad_output' }]);
  }, { editResult: { ok: true, value: { edits: [{ field: 'generatedCode', find: before, replace: helper }] }, inputTokens: 1, outputTokens: 1 } });
});

test('create without references refuses a file address', async () => {
  await withServer(async (url, data) => {
    const response = await post(url);
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: 'ai_bad_output' });
    assert.equal(data.saved.length, 0);
    assert.deepEqual(data.finished, [{ id: 1, status: 'failed', error: 'ai_bad_output' }]);
  }, { result: { ok: true, value: { ...answer, htmlCode: '<img src="/files/' + 'a'.repeat(32) + '">' }, inputTokens: 1, outputTokens: 1 } });
});

for (const [name, path, code, status] of [
  ['create top-level await', 'create', 'await fetch("https://example.com");', 502],
  ['create syntax error', 'create', 'const = ;', 502],
  ['edit top-level await', 'edit', 'await fetch("https://example.com");', 502],
  ['edit syntax error', 'edit', 'const = ;', 502],
  ['create valid script', 'create', 'const value = 1;', 201],
  ['edit valid script', 'edit', 'const value = 1;', 201],
  ['async function await', 'create', 'async function f() { await work(); }', 201],
  ['await in strings and comments', 'edit', 'const word = "await"; // await\n/* await */', 201],
  ['media helper import', 'create', 'async function f() { await import("/vendor/media-helper.js"); }', 502],
  ['vendor import', 'create', 'async function f() { await import("/vendor/other.js"); }', 502],
  ['files import', 'edit', 'async function f() { await import("/files/item.js"); }', 502],
  ['remote create import', 'create', 'async function f() { await import("https://example.com/mod.js"); }', 201],
  ['remote edit import', 'edit', 'async function f() { await import("https://example.com/mod.js"); }', 201],
  ['import in strings and comments', 'edit', 'const word = "import("; // import("/x")\n/* import("/x") */', 201],
  ['relative import', 'create', 'import("../module.js");', 502],
  ['protocol-relative remote import', 'create', 'import("//example.com/module.js");', 201],
] as const) test('AI script check: ' + name, async () => {
  await withServer(async (url, data) => {
    const response = path === 'create' ? await post(url) :
      await postEdit(url, 'my-world', { baseVersionId: 7, target: 'js', prompt: 'Change the code' });
    assert.equal(response.status, status, await response.clone().text());
    assert.equal(data.saved.length + data.editSaves.length, status === 201 ? 1 : 0);
    if (status === 502) {
      assert.deepEqual(await response.json(), { error: 'ai_bad_output' });
      assert.deepEqual(data.finished, [{ id: 1, status: 'failed', error: 'ai_bad_output' }]);
    }
  }, path === 'create'
    ? { result: { ok: true, value: { ...answer, generatedCode: code }, inputTokens: 1, outputTokens: 1 } }
    : { editResult: { ok: true, value: { edits: [{ field: 'generatedCode', find: 'document.body.dataset.ready = "yes";', replace: code }] }, inputTokens: 1, outputTokens: 1 } });
});

for (const [name, htmlCode] of [
  ['inline script syntax', '<script>await work();</script>'],
  ['inline script import', '<script>import("/vendor/other.js");</script>'],
] as const) test('AI HTML check: ' + name, async () => {
  await withServer(async (url, data) => {
    const response = await post(url);
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: 'ai_bad_output' });
    assert.equal(data.saved.length, 0);
  }, { result: { ok: true, value: { ...answer, htmlCode }, inputTokens: 1, outputTokens: 1 } });
});

for (const target of ['absolute', 'protocol-relative'] as const) test('AI script check: own origin ' + target, async () => {
  await withServer(async (url, data) => {
    data.generator.create = async () => ({
      ok: true, value: { ...answer, generatedCode: 'import(' + JSON.stringify(target === 'absolute' ? url + '/module.js' : url.replace(/^http:/, '') + '/module.js') + ');' },
      inputTokens: 1, outputTokens: 1,
    });
    const response = await post(url);
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: 'ai_bad_output' });
    assert.equal(data.saved.length, 0);
  });
});

test('keyword bypass without a click helper cannot change code outside settings', async () => {
  for (const [field, find, replace] of [
    ['htmlCode', 'Hi', 'Changed'],
    ['cssCode', 'red', 'blue'],
    ['generatedCode', 'ready', 'changed'],
  ] as const) {
    await withServer(async (url, data) => {
      const response = await postEdit(url, 'my-world', {
        baseVersionId: 7, target: 'settings', prompt: 'Change camera settings and the artwork',
      });
      assert.equal(response.status, 422);
      assert.deepEqual(await response.json(), { error: 'ai_no_change' });
      assert.equal(data.editCalls, 1);
      assert.equal(data.editSaves.length, 0);
    }, { editResult: { ok: true, value: { edits: [{ field, find, replace }] }, inputTokens: 1, outputTokens: 1 } });
  }
});

test('keyword bypass without a click helper still saves a settings-only edit', async () => {
  await withServer(async (url, data) => {
    setHtml(data, setting('top'));
    const response = await postEdit(url, 'my-world', {
      baseVersionId: 7, target: 'settings', prompt: 'Change camera settings',
    });
    assert.equal(response.status, 201);
    assert.equal(data.editSaves[0]?.code.htmlCode, setting('bottom'));
  }, { editResult: { ok: true, value: { edits: [{ field: 'htmlCode', find: 'top', replace: 'bottom' }] }, inputTokens: 1, outputTokens: 1 } });
});

test('placement size rejection finishes the run as bad output and reports the limit', async () => {
  await withServer(async (url, data) => {
    data.workspaceStore.createDraft = async () => { throw new VersionCodeLimitError(); };
    data.editorStore.save = async () => { throw new VersionCodeLimitError(); };
    for (const response of [await post(url), await postEdit(url)]) {
      assert.equal(response.status, 413);
      assert.deepEqual(await response.json(), { error: 'piece_too_large' });
    }
    assert.deepEqual(data.finished.map(run => run.error), ['ai_bad_output', 'ai_bad_output']);
  });
});

test('AI settings edits cannot change photo type or drawing permission', async () => {
  for (const [attribute, value, replacement] of [
    ['data-piece-type', 'code', 'photo'], ['data-drawing', 'off', 'anyone'],
  ]) await withServer(async (url, data) => {
    setHtml(data, '<div id="augmentrart-settings" data-click-placement="exact" ' + attribute + '="' + value + '" hidden></div>');
    const response = await postEdit(url, 'my-world', { baseVersionId: 7, target: 'settings', prompt: 'Change camera settings' });
    assert.equal(response.status, 422);
    assert.equal(data.editSaves.length, 0);
  }, { editResult: { ok: true, value: { edits: [{ field: 'htmlCode', find: attribute + '="' + value + '"', replace: attribute + '="' + replacement + '"' }] }, inputTokens: 1, outputTokens: 1 } });
});

test('reference pictures are checked before reservation and never saved as media', async () => {
  await withServer(async (url, data) => {
    const png = Buffer.alloc(2 * 1024 * 1024);
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(png);
    const image = (bytes: Buffer) => ({ contentType: 'image/png', base64: bytes.toString('base64') });
    for (const bytes of [Buffer.concat([png, Buffer.from([0])]), Buffer.from('not a picture')]) {
      const response = await post(url, { prompt: 'A world', image: image(bytes) });
      assert.equal(response.status, 400);
      assert.equal(data.reservations, 0);
      assert.equal(data.createCalls, 0);
    }
    const response = await post(url, { prompt: 'A world', image: image(png) });
    assert.equal(response.status, 201);
    assert.equal(data.reservations, 1);
    assert.equal(data.createCalls, 1);
    assert.deepEqual(data.lastImage, image(png));
    assert.ok(!JSON.stringify(data.saved).includes(png.toString('base64')));
    assert.equal(data.saved[0]?.content?.mediaRefs, undefined);
  });
});

test('reference images reach edits and are rejected on click repairs', async () => {
  await withServer(async (url, data) => {
    const image = { contentType: 'image/gif', base64: Buffer.from('GIF89a').toString('base64') };
    const edit = await postEdit(url, 'my-world', { baseVersionId: 7, target: 'html', prompt: 'Say hello', image });
    assert.equal(edit.status, 201);
    assert.deepEqual(data.lastImage, image);
    assert.ok(!JSON.stringify(data.editSaves).includes(image.base64));
    const repair = await fetch(url + '/api/ai/pieces/my-world/repairs/click-placement', {
      method: 'POST', headers: { authorization: 'Bearer user-1', 'content-type': 'application/json' },
      body: JSON.stringify({ baseVersionId: 7, image }),
    });
    assert.equal(repair.status, 400);
    assert.equal(data.reservations, 1);
    assert.equal(data.editCalls, 1);
  });
});


test('AI create cannot set photo registry settings', async () => {
  await withServer(async (url, data) => {
    assert.equal((await post(url)).status, 201);
    assert.doesNotMatch(data.saved[0]!.content!.code!.htmlCode, /data-(piece-type|drawing)=/);
  }, { result: { ok:true, value: { ...answer, htmlCode:'<main>Hi</main><div id="augmentrart-settings" data-piece-type="photo" data-drawing="anyone"></div>' }, inputTokens:1, outputTokens:1 } });
});

test('history IDs outside PostgreSQL integer range are unknown', async () => {
  await withServer(async (url, data) => {
    const fail = async () => { throw new Error('out-of-range ID reached database'); };
    data.aiStore.readReference = fail; data.aiStore.readPicture = fail; data.aiStore.deleteReference = fail;
    for (const [suffix, method] of [['','GET'],['/picture','GET'],['','DELETE']]) {
      const response = await fetch(url + '/api/ai/runs/3000000000' + suffix, { method, headers:{Authorization:'Bearer user-1'} });
      assert.equal(response.status,404, await response.text());
    }
  });
});

test('AI creation strips visitor download permission', async () => {
  const htmlCode = '<div id="augmentrart-settings" data-visitor-download="on" data-forking="on"></div><main>Art</main>';
  await withServer(async (url, data) => {
    const response = await post(url);
    assert.equal(response.status, 201);
    assert.ok(data.saved[0]?.content);
    assert.ok(data.saved[0].content.code);
    assert.ok(!data.saved[0].content.code.htmlCode.includes('data-visitor-download'));
    assert.ok(!data.saved[0].content.code.htmlCode.includes('data-forking'));
  }, { result: { ok: true, value: { ...answer, htmlCode }, inputTokens: 1, outputTokens: 1 } });
});
