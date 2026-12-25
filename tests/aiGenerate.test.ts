import assert from 'node:assert/strict';
import test from 'node:test';
import { createAiGenerator, type AiProvider, type AiProviderResponse, type AiRequest } from '../src/server/ai/generate.js';

const createAnswer = JSON.stringify({ title: 'World', htmlCode: '<p>hi</p>', cssCode: '', generatedCode: '' });
function fake(response: AiProviderResponse | Error, seen: AiRequest[] = []): AiProvider {
  return { async generate(request) { seen.push(request); if (response instanceof Error) throw response; return response; } };
}

test('create and edit use the selected provider and configured model with structured schemas', async () => {
  const seen: AiRequest[] = [];
  const provider = fake({ text: createAnswer, inputTokens: 3, outputTokens: 8, finish: 'stop' }, seen);
  const generator = createAiGenerator({ provider: 'mistral', model: 'mistral-small-latest', apiKey: 'fake-key', providers: { mistral: provider } });
  const created = await generator.create('Make a calm little landscape');
  assert.deepEqual(created, { ok: true, value: JSON.parse(createAnswer), inputTokens: 3, outputTokens: 8 });
  assert.equal(seen[0]?.kind, 'create');
  assert.equal(seen[0]?.model, 'mistral-small-latest');
  assert.equal((seen[0]?.schema as { required: string[] }).required.length, 4);

  const editProvider = fake({ text: JSON.stringify({ edits: [{ field: 'cssCode', find: 'red', replace: 'blue' }] }), inputTokens: 2, outputTokens: 5, finish: 'stop' }, seen);
  const edited = await createAiGenerator({ apiKey: 'fake-key', providers: { mistral: editProvider } }).edit({ title: 'World', htmlCode: '', cssCode: 'red', generatedCode: '' }, 'css', 'Make it blue');
  assert.deepEqual(edited, { ok: true, value: { edits: [{ field: 'cssCode', find: 'red', replace: 'blue' }] }, inputTokens: 2, outputTokens: 5 });
  assert.equal(seen[1]?.kind, 'edit');
  assert.equal(seen[1]?.model, 'mistral-medium-latest');
});

test('missing key, stub with real key, and unknown provider fail closed', async () => {
  assert.deepEqual(await createAiGenerator({ apiKey: '' }).create('hello'), { ok: false, error: 'ai_not_configured', reachedProvider: false });
  assert.deepEqual(await createAiGenerator({ apiKey: 'real-looking-key', stub: '1' }).create('hello'), { ok: false, error: 'ai_not_configured', reachedProvider: false });
  assert.deepEqual(await createAiGenerator({ provider: 'unknown', apiKey: 'fake-key', stub: '' }).create('hello'), { ok: false, error: 'ai_not_configured', reachedProvider: false });
  assert.deepEqual(await createAiGenerator({ apiKey: '', stub: '1' }).create('hello'), { ok: true, value: { title: 'A Small Imagined World', htmlCode: '<main>Made from a thought</main>', cssCode: 'body { color: #fff; background: #18213b; }', generatedCode: '' }, inputTokens: 12, outputTokens: 24 });
});

test('prompt and oversized edit are refused before reaching the provider', async () => {
  let calls = 0;
  const provider: AiProvider = { async generate() { calls += 1; return { text: createAnswer, inputTokens: 1, outputTokens: 1, finish: 'stop' }; } };
  const generator = createAiGenerator({ apiKey: 'fake-key', providers: { mistral: provider } });
  assert.deepEqual(await generator.create('x'.repeat(1001)), { ok: false, error: 'invalid', reachedProvider: false });
  assert.deepEqual(await generator.edit({ htmlCode: 'x'.repeat(40001), cssCode: '', generatedCode: '' }, 'html', 'change it'), { ok: false, error: 'ai_bad_output', reachedProvider: false });
  assert.equal(calls, 0);
});

test('provider outcomes map to named errors and preserve send accounting', async (t) => {
  const cases: Array<[string, AiProviderResponse | Error, string, boolean]> = [
    ['provider error finish', { text: '', inputTokens: 2, outputTokens: 1, finish: 'error' }, 'ai_unavailable', true],
    ['refusal', { text: '', inputTokens: 1, outputTokens: 1, finish: 'refusal' }, 'ai_refused', true],
    ['cut off', { text: '', inputTokens: 1, outputTokens: 16000, finish: 'length' }, 'ai_too_long', true],
    ['empty', { text: '', inputTokens: 1, outputTokens: 0, finish: 'stop' }, 'ai_empty', true],
    ['bad JSON', { text: '{', inputTokens: 1, outputTokens: 2, finish: 'stop' }, 'ai_bad_output', true],
    ['bad shape', { text: JSON.stringify({ wrong: true }), inputTokens: 1, outputTokens: 2, finish: 'stop' }, 'ai_bad_output', true],
    ['provider failure after send', Object.assign(new Error('failure'), { reachedProvider: true }), 'ai_unavailable', true],
    ['provider failure before send', Object.assign(new Error('failure'), { reachedProvider: false }), 'ai_unavailable', false],
  ];
  for (const [name, response, error, reachedProvider] of cases) await t.test(name, async () => {
    const result = await createAiGenerator({ apiKey: 'fake-key', providers: { mistral: fake(response) } }).create('hello');
    assert.equal(result.ok, false);
    if (!result.ok) { assert.equal(result.error, error); assert.equal(result.reachedProvider, reachedProvider); }
  });
});

test('default model and optional reference reach the provider', async () => {
  const requests: AiRequest[] = [];
  const provider: AiProvider = { async generate(request) {
    requests.push(request);
    return { text: JSON.stringify({ title: 'World', htmlCode: '<main></main>', cssCode: '', generatedCode: '' }), inputTokens: 1, outputTokens: 1, finish: 'stop' };
  } };
  const image = { contentType: 'image/png' as const, base64: 'iVBORw0KGgo=' };
  const generator = createAiGenerator({ provider: 'mistral', model: '', apiKey: 'fake', stub: '', providers: { mistral: provider } });
  await generator.create('A world', [], image);
  await generator.create('A world');
  assert.equal(requests[0]?.model, 'mistral-medium-latest');
  assert.deepEqual(requests[0]?.image, image);
  assert.equal(requests[1]?.image, undefined);
  await createAiGenerator({ model: 'override', apiKey: 'fake', stub: '', providers: { mistral: provider } }).create('A world');
  assert.equal(requests[2]?.model, 'override');
});

test('fixture records the reference without a provider call', async () => {
  const { createFixtureProvider } = await import('../src/server/ai/stub.js');
  const seen: AiRequest[] = [];
  const provider = createFixtureProvider(request => seen.push(request));
  const image = { contentType: 'image/gif' as const, base64: 'R0lGODlh' };
  const generator = createAiGenerator({ apiKey: 'fake', stub: '', providers: { mistral: provider } });
  await generator.create('A world', [], image);
  assert.deepEqual(seen[0]?.image, image);
  assert.match(seen[0]?.system ?? '', /reference for the user/);
});
