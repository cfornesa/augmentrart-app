import type { AiProvider, AiRequest, AiProviderResponse } from './generate.js';

export function createFixtureProvider(): AiProvider {
  return {
    async generate(request: AiRequest): Promise<AiProviderResponse> {
      if (request.prompt.includes('[stub:before-send]')) throw Object.assign(new Error('Fixture failed before send'), { reachedProvider: false });
      if (request.prompt.includes('[stub:fail]')) throw Object.assign(new Error('Fixture provider failure'), { reachedProvider: true });
      if (request.prompt.includes('[stub:empty]')) return { text: '', inputTokens: 0, outputTokens: 0, finish: 'stop' };
      if (request.prompt.includes('[stub:refuse]')) return { text: '', inputTokens: 2, outputTokens: 1, finish: 'refusal' };
      if (request.prompt.includes('[stub:cutoff]')) return { text: '', inputTokens: 2, outputTokens: 16000, finish: 'length' };
      if (request.prompt.includes('[stub:broken]')) return { text: '{broken', inputTokens: 2, outputTokens: 1, finish: 'stop' };
      const answer = request.kind === 'create'
        ? { title: 'A Small Imagined World', htmlCode: '<main>Made from a thought</main>', cssCode: 'body { color: #fff; background: #18213b; }', generatedCode: '' }
        : request.prompt.includes('[stub:repair]') || request.prompt.includes('Requested edit: Repair click placement.')
          ? { edits: [{ field: 'generatedCode', find: 'const y = e.clientY - rect.top;', replace: 'const y = window.augmentrartPoint(e, interactionArea).y;' }, { field: 'generatedCode', find: '(y / rect.height) * 40 + 10', replace: '(y / rect.height) * 100' }, { field: 'generatedCode', find: 'createRipple(e.clientX, e.clientY)', replace: 'createRipple(x, y)' }] }
          : request.prompt.includes('[stub:settings]')
            ? { edits: [{ field: 'htmlCode', find: 'data-click-placement="exact"', replace: 'data-click-placement="top"' }] }
        : request.prompt.includes('[stub:repeat]')
          // One pair for a letter the created piece holds twice; the edit rule changes both places.
          ? { edits: [{ field: 'htmlCode', find: 'o', replace: '0' }] }
          : { edits: [{ field: 'htmlCode', find: '', replace: '\n<!-- a small change -->' }] };
      return { text: JSON.stringify(answer), inputTokens: 12, outputTokens: 24, finish: 'stop' };
    },
  };
}
