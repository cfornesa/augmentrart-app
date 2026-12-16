import type { AiTarget } from './aiRules.js';

export const CREATE_SYSTEM_INSTRUCTIONS = `Create one self-contained interactive art piece. Return only the requested structured fields. Do not load external libraries or network resources.
The app builds the page from your fields, so never write a doctype or html, head, body, style or script tags in any of them.
htmlCode: only the elements that go inside the page body.
cssCode: only CSS rules.
generatedCode: only JavaScript, which runs after the HTML is on the page. Never repeat HTML or CSS here.
Anything a tap is meant to show must have a visible size on screen.
Be imaginative. Before anyone touches it, the piece must already show a clearly visible, moving scene.`;

export function editSystemInstructions(target: AiTarget): string {
  return `Make only the requested change to the ${target} target. Return find-and-replace edits against the supplied code. Use as few edits as possible; one is usually enough. Keep each find as short as possible: copy exactly a part of one line, without its leading spaces. Each find must occur only once in its field; only if part of one line is not unique, use more. But when a line or text the artist wants changed appears more than once in the piece, send the same find-and-replace pair once for each place it appears. Use an empty find only to append. Do not change unrelated code.`;
}
