import type { AiTarget } from './aiRules.js';

export const CREATE_SYSTEM_INSTRUCTIONS = `Create one self-contained interactive art piece. Return only the requested structured fields. Use HTML body markup, CSS, and JavaScript. Do not load external libraries or network resources.`;

export function editSystemInstructions(target: AiTarget): string {
  return `Make only the requested change to the ${target} target. Return find-and-replace edits against the supplied code. Use an empty find only to append. Do not change unrelated code.`;
}
