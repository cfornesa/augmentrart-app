import type { AiTarget } from './aiRules.js';

export const CREATE_SYSTEM_INSTRUCTIONS = `Create one self-contained interactive art piece. Return only the requested structured fields. Do not load external libraries or network resources.
The app builds the page from your fields, so never write a doctype or html, head, body, style or script tags in any of them.
htmlCode: only the elements that go inside the page body.
cssCode: only CSS rules.
generatedCode: only JavaScript, which runs after the HTML is on the page. Never repeat HTML or CSS here.
Anything a tap is meant to show must have a visible size on screen.
For click positions, use window.augmentrartPoint(event, element). Set a named area in the augmentrart settings element only when the person asks for it in plain words.
Be imaginative. Before anyone touches it, the piece must already show a clearly visible, moving scene.`;

export function editSystemInstructions(target: AiTarget): string {
  return `Make only the requested change to the ${target} target. Return find-and-replace edits against the supplied code. Use as few edits as possible; one is usually enough. Keep each find as short as possible: copy exactly a part of one line, without its leading spaces. Use an empty find only to append. Do not change unrelated code.`;
}
