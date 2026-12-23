import assert from 'node:assert/strict';
import test from 'node:test';
import { mediaInstructions } from '../src/core/aiInstructions.js';
import { mediaOutputValid, preservesFileAddresses, type PromptMedia } from '../src/core/mediaRules.js';
import { createAiGenerator, type AiRequest } from '../src/server/ai/generate.js';

const image: PromptMedia = { fileId: 'a'.repeat(32), title: 'Cloud', altText: 'White cloud', intent: 'Sky', sortOrder: 0, role: 'image' };
const model: PromptMedia = { fileId: 'b'.repeat(32), title: 'Moon', altText: 'Round moon', intent: 'Planet', sortOrder: 1, role: 'model' };

test('media instructions select capabilities and preserve literal addresses and order', () => {
  const none = mediaInstructions([], 'create');
  assert.match(none, /no media references/);
  assert.doesNotMatch(none, /\/files\/[a-f0-9]{32}|loadTexture|loadModel/);
  assert.match(mediaInstructions([], 'edit'), /Keep every other existing \/files\//);
  const picture = mediaInstructions([image], 'create');
  assert.match(picture, /img element/);
  assert.match(picture, /loadTexture/);
  assert.doesNotMatch(picture, /loadModel/);
  const moon = mediaInstructions([model], 'create');
  assert.match(moon, /loadModel.*3 units/);
  assert.doesNotMatch(moon, /loadTexture/);
  const mixed = mediaInstructions([model, image], 'edit');
  for (const value of ['/files/' + model.fileId, '/files/' + image.fileId, 'Moon', 'Round moon', 'Planet', 'Sky']) assert.ok(mixed.includes(value));
  assert.ok(mixed.indexOf(model.fileId) < mixed.indexOf(image.fileId));
});

test('provider wiring receives identical request text for the same input', async () => {
  const requests: AiRequest[] = [];
  const provider = { async generate(request: AiRequest) {
    requests.push(request);
    return { text: JSON.stringify({ title: 'World', htmlCode: '<p>Art</p>', cssCode: '', generatedCode: '' }), inputTokens: 1, outputTokens: 1, finish: 'stop' as const };
  } };
  for (const name of ['first', 'second']) {
    const generator = createAiGenerator({ provider: name, model: 'test', apiKey: 'test', stub: '', providers: { [name]: provider } });
    await generator.create('A world', [image, model]);
  }
  assert.deepEqual(requests[0], requests[1]);
});

test('model output must be 3D and edits retain existing file addresses', () => {
  const flat = { htmlCode: '<p>Art</p>', cssCode: '', generatedCode: '' };
  const world = { ...flat, htmlCode: '<a-scene></a-scene>' };
  assert.equal(mediaOutputValid(flat, [model]), false);
  assert.equal(mediaOutputValid(world, [model]), true);
  const withFile = { ...flat, htmlCode: '<img src="/files/' + image.fileId + '">' };
  assert.equal(preservesFileAddresses(withFile, flat), false);
  assert.equal(preservesFileAddresses(withFile, withFile), true);
});

test('edit policy protects listed files and allows requested changes to other files', () => {
  for (const refs of [[], [image]]) {
    const policy = mediaInstructions(refs, 'edit');
    assert.match(policy, /keep listed addresses/i);
    assert.match(policy, /keep every other existing \/files\/ address unless the request asks to remove or replace it/i);
  }
});

test('media instructions explain the 3D helper and scene', () => {
  for (const refs of [[image], [model], [image, model]]) {
    const instructions = mediaInstructions(refs, 'create');
    assert.ok(instructions.includes('<script src="/vendor/media-helper.js"></script>'));
    assert.match(instructions, /exception.*script|script.*exception/i);
    assert.match(instructions, /never.*import/i);
    assert.match(instructions, /window\.THREE/);
    assert.match(instructions, /window\.AugmentrMedia/);
    assert.match(instructions, /new THREE\.Scene\(\)/);
    assert.match(instructions, /new THREE\.WebGLRenderer\(\)/);
    assert.match(instructions, /camera/i);
    assert.match(instructions, /lights/i);
    assert.match(instructions, /group.*scene/i);
    assert.match(instructions, /render.*loop/i);
    assert.match(instructions, /async function/i);
    assert.doesNotMatch(instructions, /model-viewer/i);
  }
});

test('general instructions forbid top-level await and explain async calls', async () => {
  const { CREATE_SYSTEM_INSTRUCTIONS, editSystemInstructions } = await import('../src/core/aiInstructions.js');
  for (const instructions of [CREATE_SYSTEM_INSTRUCTIONS, editSystemInstructions('js')]) {
    assert.match(instructions, /top-level await/i);
    assert.match(instructions, /async function/i);
    assert.match(instructions, /call/i);
  }
});
