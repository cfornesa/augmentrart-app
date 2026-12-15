import type { AiEditAnswer, AiPieceCode, AiTarget } from './aiRules.js';

export type AiEditResult = { ok: true; code: AiPieceCode } | { ok: false };

const targetField: Partial<Record<AiTarget, keyof AiPieceCode>> = {
  html: 'htmlCode',
  css: 'cssCode',
  js: 'generatedCode',
};

export function applyAiEdit(code: AiPieceCode, target: AiTarget, edits: AiEditAnswer['edits']): AiEditResult {
  const changed = { ...code };
  const groups = new Map<string, AiEditAnswer['edits']>();
  for (const edit of edits) {
    const key = JSON.stringify([edit.field, edit.find, edit.replace]);
    groups.set(key, [...(groups.get(key) ?? []), edit]);
  }
  for (const group of groups.values()) {
    const edit = group[0]!;
    const required = targetField[target];
    if (required && edit.field !== required) return { ok: false };
    let value = changed[edit.field];
    if (edit.find === '') {
      if (group.length !== 1) return { ok: false };
      value += edit.replace;
    } else {
      const exact: number[] = [];
      for (let at = value.indexOf(edit.find); at !== -1; at = value.indexOf(edit.find, at + edit.find.length)) exact.push(at);
      if (exact.length === group.length) {
        for (const at of exact.reverse()) value = value.slice(0, at) + edit.replace + value.slice(at + edit.find.length);
      } else if (exact.length === 0) {
        const lines = value.split('\n');
        const findLines = edit.find.split('\n');
        const loose: number[] = [];
        const normalize = (line: string) => line.replace(/^\s+|\s+$/g, '');
        for (let i = 0; i <= lines.length - findLines.length; i++) {
          if (findLines.every((line, j) => normalize(lines[i + j]!) === normalize(line))) loose.push(i);
        }
        if (loose.length !== group.length) return { ok: false };
        for (const i of loose.reverse()) {
          lines.splice(i, findLines.length, edit.replace);
        }
        value = lines.join('\n');
      } else return { ok: false };
    }
    changed[edit.field] = value;
  }
  if (changed.htmlCode === code.htmlCode && changed.cssCode === code.cssCode && changed.generatedCode === code.generatedCode) return { ok: false };
  return { ok: true, code: changed };
}
