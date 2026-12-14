import { Mistral } from '@mistralai/mistralai';
import type { AiProvider, AiRequest, AiProviderResponse } from '../generate.js';

function contentText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.map((part) => typeof part === 'object' && part !== null && 'text' in part ? String((part as { text: unknown }).text) : '').join('');
}

export function createMistralProvider(apiKey?: string): AiProvider | undefined {
  if (!apiKey) return undefined;
  const client = new Mistral({ apiKey, retryConfig: { strategy: 'none' }, timeoutMs: 180000 });
  return {
    async generate(request: AiRequest): Promise<AiProviderResponse> {
      const stream = await client.chat.stream({
        model: request.model,
        maxTokens: 16000,
        stream: true,
        messages: [
          { role: 'system', content: request.system },
          { role: 'user', content: request.prompt },
        ],
        responseFormat: { type: 'json_schema', jsonSchema: { name: `${request.kind}_answer`, schemaDefinition: request.schema, strict: true } },
      }, { timeoutMs: 180000 });
      let text = '';
      let finish: AiProviderResponse['finish'] = 'stop';
      let inputTokens = 0;
      let outputTokens = 0;
      for await (const event of stream) {
        const chunk = event.data;
        const choice = chunk.choices[0];
        if (choice?.delta.content) text += contentText(choice.delta.content);
        if (choice?.finishReason === 'length') finish = 'length';
        else if (choice?.finishReason === 'error') finish = 'refusal';
        if (chunk.usage) {
          inputTokens = chunk.usage.promptTokens ?? inputTokens;
          outputTokens = chunk.usage.completionTokens ?? outputTokens;
        }
      }
      return { text, inputTokens, outputTokens, finish };
    },
  };
}
