import type { PromptMedia } from './mediaRules.js';
import { PIECE_SETTINGS } from './pieceRegistry.js';
import type { AiTarget } from './aiRules.js';

export const CREATE_SYSTEM_INSTRUCTIONS = `Create one self-contained interactive art piece. Return only the requested structured fields. Do not load external libraries or network resources.
The app builds the page from your fields, so never write a doctype or html, head, body, style or script tags in any of them.
htmlCode: only the elements that go inside the page body.
cssCode: only CSS rules.
generatedCode: only JavaScript, which runs as a classic script after the HTML is on the page. Never repeat HTML or CSS here.
Never use top-level await. Wrap async work in an async function and call that function from the code.
Anything a tap is meant to show must have a visible size on screen.
For click positions, use window.augmentrartPoint(event, element). Set a named area in the augmentrart settings element only when the person asks for it in plain words.
Be imaginative. Before anyone touches it, the piece must already show a clearly visible, moving scene.`;

export const CLICK_REPAIR_REQUEST = 'Repair click placement.';

export const CLICK_REPAIR_PROMPT = `Repair this piece so clicks land where the artist clicks.
1. Find the piece's click or pointer handler on its main interaction area.
2. Return ONE find and replace pair. The find text is the complete existing handler. The replace text is the complete corrected handler. Do not return a partial edit.
3. In the corrected handler, get the point in this form: const point = window.augmentrartPoint(event, AREA); AREA is the interaction area element itself. Never pass the result of getBoundingClientRect(). The helper reads the element itself and already applies the piece's click placement value.
4. The helper returns the point in two forms: point.x and point.y in pixels, and point.xPercent and point.yPercent in percents. Both forms hold the same point, with the click placement already applied.
5. Give each created element the form its own code already uses. If the element is placed with percent values for left and top, use point.xPercent and point.yPercent. If a function the piece defines takes pixel numbers, pass point.x and point.y. Read the function or the style lines to learn which form each one takes before you write the call.
6. Never convert between the forms. Do not multiply or divide the point by window.innerWidth, window.innerHeight, or any other size, and do not pass a percent where a pixel number is expected, or a pixel number where a percent is expected.
7. Delete any code that maps the click into a smaller range, such as multiplying a fraction or a percent by 40, 50, or any other range number. Delete any second placement that uses raw click coordinates.
8. Change nothing else. The code that places the first elements before any click stays exactly as it is.`;

export function editSystemInstructions(target: AiTarget): string {
  if (target === 'js') return `Make only the requested change to the js target. Return find-and-replace edits against the supplied code. Preserve unrelated code.
Never use top-level await. Wrap async work in an async function and call that function from the code.
When the requested edit is exactly "${CLICK_REPAIR_REQUEST}", use these internal repair instructions:
${CLICK_REPAIR_PROMPT}`;
  if (target === 'settings') return `Change only registered attributes on the augmentrart-settings element. Return find-and-replace edits against HTML. Preserve all other code. Allowed settings: ${PIECE_SETTINGS.map(item => `${item.name} (${item.attribute}): ${item.values.join('|')}; default ${item.default}`).join('. ')}. For recurring audio, use an uploaded audio file path /files/ followed by its 32-character lowercase hexadecimal ID, or an empty value to clear it. Sound effects are a comma-separated ordered list of bitcrusher, flanger and ringmodulator, without repeats. An empty value disables effects. For immersive settings, same inherits the regular value. Piece kind is an artist override.`;
  return `Make only the requested change to the ${target} target. Return find-and-replace edits against the supplied code. Use as few edits as possible; one is usually enough. Keep each find as short as possible: copy exactly a part of one line, without its leading spaces. Use an empty find only to append. Do not change unrelated code.`;
}

export function mediaInstructions(refs: readonly PromptMedia[], mode: 'create' | 'edit'): string {
  const policy = mode === 'edit'
    ? 'Keep listed addresses. Keep every other existing /files/ address unless the request asks to remove or replace it.' +
      (refs.length ? ' Use the selected files for their stated intents. Write each address as literal text in the code.' : '')
    : refs.length ? 'Use the selected files for their stated intents. Write each address as literal text in the code.'
      : 'Include no media references in the generated code.';
  const blocks = [policy, 'The app-served /vendor/media-helper.js and the listed files are the only exceptions to the rule against external libraries or network resources.'];
  if (refs.some(ref => ref.role === 'image')) {
    blocks.push('For a 2D piece show a picture with an img element. For a background picture show the whole picture unless the artist asks to fill the frame. For a 3D piece load a picture as a texture with window.AugmentrMedia.loadTexture(address).');
  }
  if (refs.some(ref => ref.role === 'model')) {
    blocks.push('Make this a 3D piece. Load a model with window.AugmentrMedia.loadModel(address). It returns a promise of a centred group auto-fitted to 3 units.');
  }
  if (refs.some(ref => ref.role === 'image' || ref.role === 'model')) {
    blocks.push('For a 3D piece put exactly <script src="/vendor/media-helper.js"></script> in htmlCode. This is the one allowed exception to the no-script-tags rule. Never use import or import() for this app’s files; it fails in the sandbox. The helper sets window.THREE and window.AugmentrMedia. In JavaScript create new THREE.Scene(), a camera, lights and a new THREE.WebGLRenderer(). Add the loaded group to the scene; the group is not a page element. Render in a loop. Await helper calls inside an async function and call that function from the code.');
  }
  if (refs.length) blocks.push('Selected files (in order):\n' + refs.map(ref => JSON.stringify({
    address: '/files/' + ref.fileId, title: ref.title, altText: ref.altText, intent: ref.intent, role: ref.role,
  })).join('\n'));
  return blocks.join('\n');
}

export const referenceImageInstruction = 'The picture is a reference for the user’s intent, not a rule. Do not link or embed it in the piece.';
