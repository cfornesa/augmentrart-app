import type { AiEditAnswer, AiPieceCode, AiTarget } from './aiRules.js';

export type AiEditResult = { ok: true; code: AiPieceCode } | { ok: false };

const targetField: Partial<Record<AiTarget, keyof AiPieceCode>> = {
  html: 'htmlCode',
  css: 'cssCode',
  js: 'generatedCode',
};

export function applyAiEdit(code: AiPieceCode, target: AiTarget, edits: AiEditAnswer['edits']): AiEditResult {
  const changed = { ...code };
  for (const edit of edits) {
    const required = targetField[target];
    if (required && edit.field !== required) return { ok: false };
    let value = changed[edit.field];
    if (edit.find === '') {
      value += edit.replace;
    } else {
      const first = value.indexOf(edit.find);
      if (first === -1 || value.indexOf(edit.find, first + edit.find.length) !== -1) return { ok: false };
      value = value.slice(0, first) + edit.replace + value.slice(first + edit.find.length);
    }
    changed[edit.field] = value;
  }
  if (changed.htmlCode === code.htmlCode && changed.cssCode === code.cssCode && changed.generatedCode === code.generatedCode) return { ok: false };
  return { ok: true, code: changed };
}
