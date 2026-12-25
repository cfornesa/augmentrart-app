export const AI_TARGETS = ['background', 'visual-object', 'audio', 'overlay', 'settings', 'html', 'css', 'js'] as const;
export type AiTarget = typeof AI_TARGETS[number];
export const AI_LIMITS = {
  promptCharacters: { min: 1, max: 1000 },
  inFlightPerArtist: 1,
  inFlightApp: 3,
  dailyPerArtist: 50,
  dailyApp: 200,
  editCodeCharacters: 40000,
  staleRunMs: 5 * 60 * 1000,
  outputTokens: 16000,
  timeoutMs: 180000,
} as const;

export type AiCreateAnswer = { title: string; htmlCode: string; cssCode: string; generatedCode: string };
export type AiEditAnswer = { edits: Array<{ field: 'htmlCode' | 'cssCode' | 'generatedCode'; find: string; replace: string }> };
export type AiErrorCode = 'invalid' | 'ai_not_configured' | 'ai_refused' | 'ai_too_long' | 'ai_empty' | 'ai_bad_output' | 'ai_unavailable' | 'ai_timeout';
export type AiPieceCode = Pick<AiCreateAnswer, 'htmlCode' | 'cssCode' | 'generatedCode'>;

export function validatePrompt(prompt: unknown): 'prompt' | undefined {
  if (typeof prompt !== 'string' || prompt.trim().length < AI_LIMITS.promptCharacters.min || prompt.length > AI_LIMITS.promptCharacters.max) return 'prompt';
}

export function isAiTarget(target: unknown): target is AiTarget {
  return typeof target === 'string' && (AI_TARGETS as readonly string[]).includes(target);
}

export function codeIsWithinEditLimit(piece: AiPieceCode): boolean {
  return piece.htmlCode.length + piece.cssCode.length + piece.generatedCode.length <= AI_LIMITS.editCodeCharacters;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function checkCreateAnswer(value: unknown): AiCreateAnswer | AiErrorCode {
  if (!record(value) || typeof value.title !== 'string' || typeof value.htmlCode !== 'string' || typeof value.cssCode !== 'string' || typeof value.generatedCode !== 'string') return 'ai_bad_output';
  if (!(value.htmlCode + value.cssCode + value.generatedCode).trim()) return 'ai_empty';
  return value as AiCreateAnswer;
}

export function checkEditAnswer(value: unknown, target: AiTarget): AiEditAnswer | AiErrorCode {
  if (!record(value) || !Array.isArray(value.edits) || value.edits.length === 0) return 'ai_bad_output';
  const requiredField = target === 'html' ? 'htmlCode' : target === 'css' ? 'cssCode' : target === 'js' ? 'generatedCode' : undefined;
  for (const edit of value.edits) {
    if (!record(edit) || !['htmlCode', 'cssCode', 'generatedCode'].includes(String(edit.field)) || typeof edit.find !== 'string' || typeof edit.replace !== 'string') return 'ai_bad_output';
    if (requiredField && edit.field !== requiredField) return 'ai_bad_output';
  }
  return value as AiEditAnswer;
}

export const REFERENCE_IMAGE_LIMIT = 2 * 1024 * 1024;
export type ReferenceImage = { contentType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif'; base64: string };
