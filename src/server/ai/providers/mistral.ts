import { AI_LIMITS } from '../../../core/aiRules.js';
import { Mistral } from '@mistralai/mistralai';
import type { AiProvider, AiRequest, AiProviderResponse } from '../generate.js';

function contentText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.map((part) => typeof part === 'object' && part !== null && 'text' in part ? String((part as { text: unknown }).text) : '').join('');
}

export function createMistralProvider(apiKey?: string): AiProvider | undefined {
  if (!apiKey) return undefined;
  const client = new Mistral({ apiKey, retryConfig: { strategy: 'none' }, timeoutMs: AI_LIMITS.timeoutMs });
  return {
    async generate(request: AiRequest): Promise<AiProviderResponse> {
      const stream = await client.chat.stream({
        model: request.model,
        maxTokens: AI_LIMITS.outputTokens,
        stream: true,
        messages: [
          { role: 'system', content: request.system },
          { role: 'user', content: request.image
            ? [{ type: 'text', text: request.prompt }, { type: 'image_url', imageUrl: `data:${request.image.contentType};base64,${request.image.base64}` }]
            : request.prompt },
        ],
        responseFormat: { type: 'json_schema', jsonSchema: { name: `${request.kind}_answer`, schemaDefinition: request.schema, strict: true } },
      }, { timeoutMs: AI_LIMITS.timeoutMs });
      let text = '';
      let finish: AiProviderResponse['finish'] = 'stop';
      let inputTokens = 0;
      let outputTokens = 0;
      for await (const event of stream) {
        const chunk = event.data;
        const choice = chunk.choices[0];
        if (choice?.delta.content) text += contentText(choice.delta.content);
        if (choice?.finishReason === 'length') finish = 'length';
        else if (choice?.finishReason === 'error') finish = 'error';
        if (chunk.usage) {
          inputTokens = chunk.usage.promptTokens ?? inputTokens;
          outputTokens = chunk.usage.completionTokens ?? outputTokens;
        }
      }
      return { text, inputTokens, outputTokens, finish };
    },
  };
}
