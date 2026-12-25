import type { PromptMedia } from '../../core/mediaRules.js';
import { checkCreateAnswer, checkEditAnswer, codeIsWithinEditLimit, isAiTarget, validatePrompt, type AiCreateAnswer, type AiEditAnswer, type AiErrorCode, type AiPieceCode, type AiTarget, type ReferenceImage } from '../../core/aiRules.js';
import { CREATE_SYSTEM_INSTRUCTIONS, editSystemInstructions, mediaInstructions, referenceImageInstruction } from '../../core/aiInstructions.js';
import { createFixtureProvider } from './stub.js';
import { createMistralProvider } from './providers/mistral.js';

export type AiRequest = { kind: 'create' | 'edit'; model: string; system: string; prompt: string; schema: Record<string, unknown>; image?: ReferenceImage };
export type AiProviderResponse = { text: string; inputTokens: number; outputTokens: number; finish: 'stop' | 'length' | 'refusal' | 'error' };
export type AiProvider = { generate(request: AiRequest): Promise<AiProviderResponse> };
export type AiProviderFailure = Error & { reachedProvider: boolean };
export type AiResult<T> = { ok: true; value: T; inputTokens: number; outputTokens: number } | { ok: false; error: AiErrorCode; reachedProvider: boolean; inputTokens?: number; outputTokens?: number };
export type AiGenerator = { create(prompt: string, media?: readonly PromptMedia[], image?: ReferenceImage): Promise<AiResult<AiCreateAnswer>>; edit(piece: AiPieceCode & { title?: string }, target: AiTarget, prompt: string, media?: readonly PromptMedia[], image?: ReferenceImage): Promise<AiResult<AiEditAnswer>> };

export const CREATE_SCHEMA = { type: 'object', additionalProperties: false, required: ['title', 'htmlCode', 'cssCode', 'generatedCode'], properties: { title: { type: 'string' }, htmlCode: { type: 'string' }, cssCode: { type: 'string' }, generatedCode: { type: 'string' } } };
export const EDIT_SCHEMA = { type: 'object', additionalProperties: false, required: ['edits'], properties: { edits: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['field', 'find', 'replace'], properties: { field: { type: 'string', enum: ['htmlCode', 'cssCode', 'generatedCode'] }, find: { type: 'string' }, replace: { type: 'string' } } } } } };

function outputError(error: unknown): AiErrorCode {
  if (typeof error === 'object' && error !== null && 'name' in error && /timeout/i.test(String((error as { name: unknown }).name))) return 'ai_timeout';
  return 'ai_unavailable';
}

export function createAiGenerator(config: {
  provider?: string;
  model?: string;
  apiKey?: string;
  stub?: string;
  providers?: Record<string, AiProvider>;
} = {}): AiGenerator {
  const providerName = (config.provider ?? process.env.AI_PROVIDER) || 'mistral';
  const model = (config.model ?? process.env.AI_MODEL) || 'mistral-medium-latest';
  const apiKey = config.apiKey ?? process.env.MISTRAL_API_KEY;
  const stub = config.stub ?? process.env.AI_STUB;
  const configuredProvider = config.providers?.[providerName] ?? (providerName === 'mistral' ? createMistralProvider(apiKey) : undefined);
  const providerKnown = providerName === 'mistral' || Boolean(config.providers?.[providerName]);
  const provider = providerKnown && stub && !apiKey ? createFixtureProvider() : configuredProvider;

  async function run<T>(request: AiRequest, check: (answer: unknown) => T | AiErrorCode): Promise<AiResult<T>> {
    if (!provider || !apiKey && !stub || Boolean(stub && apiKey)) return { ok: false, error: 'ai_not_configured', reachedProvider: false };
    let reachedProvider = false;
    try {
      const response = await provider.generate(request);
      reachedProvider = true;
      if (response.finish === 'refusal') return { ok: false, error: 'ai_refused', reachedProvider, inputTokens: response.inputTokens, outputTokens: response.outputTokens };
      if (response.finish === 'length') return { ok: false, error: 'ai_too_long', reachedProvider, inputTokens: response.inputTokens, outputTokens: response.outputTokens };
      if (response.finish === 'error') return { ok: false, error: 'ai_unavailable', reachedProvider, inputTokens: response.inputTokens, outputTokens: response.outputTokens };
      if (!response.text.trim()) return { ok: false, error: 'ai_empty', reachedProvider, inputTokens: response.inputTokens, outputTokens: response.outputTokens };
      let answer: unknown;
      try { answer = JSON.parse(response.text) as unknown; } catch { return { ok: false, error: 'ai_bad_output', reachedProvider, inputTokens: response.inputTokens, outputTokens: response.outputTokens }; }
      const checked = check(answer);
      if (typeof checked === 'string') return { ok: false, error: checked as AiErrorCode, reachedProvider, inputTokens: response.inputTokens, outputTokens: response.outputTokens };
      return { ok: true, value: checked, inputTokens: response.inputTokens, outputTokens: response.outputTokens };
    } catch (error) {
      reachedProvider = typeof error === 'object' && error !== null && 'reachedProvider' in error ? Boolean((error as AiProviderFailure).reachedProvider) : true;
      return { ok: false, error: outputError(error), reachedProvider };
    }
  }

  return {
    create(prompt, media = [], image) {
      if (validatePrompt(prompt)) return Promise.resolve({ ok: false, error: 'invalid', reachedProvider: false });
      return run({ kind: 'create', model, system: CREATE_SYSTEM_INSTRUCTIONS + '\n' + mediaInstructions(media, 'create') + (image ? '\n' + referenceImageInstruction : ''), prompt, schema: CREATE_SCHEMA, ...(image ? { image } : {}) }, checkCreateAnswer);
    },
    edit(piece, target, prompt, media = [], image) {
      if (validatePrompt(prompt)) return Promise.resolve({ ok: false, error: 'invalid', reachedProvider: false });
      if (!isAiTarget(target) || !codeIsWithinEditLimit(piece)) return Promise.resolve({ ok: false, error: 'ai_bad_output', reachedProvider: false });
      return run({ kind: 'edit', model, system: editSystemInstructions(target) + '\n' + mediaInstructions(media, 'edit') + (image ? '\n' + referenceImageInstruction : ''), ...(image ? { image } : {}), prompt: `Piece: ${piece.title ?? ''}\nHTML:\n${piece.htmlCode}\nCSS:\n${piece.cssCode}\nJavaScript:\n${piece.generatedCode}\n\nRequested edit: ${prompt}`, schema: EDIT_SCHEMA }, (answer) => checkEditAnswer(answer, target));
    },
  };
}
