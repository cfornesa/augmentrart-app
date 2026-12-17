import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
const vision = root + 'node_modules/@mediapipe/tasks-vision/wasm/';
const model = root + 'src/web/features/instruments/hand_landmarker.task';
let bundle: Promise<string> | undefined;
export function instrumentBundle(): Promise<string> {
  return bundle ??= build({ entryPoints: [root + 'src/web/features/instruments/InstrumentControls.tsx'], bundle: true,
    inject: [root + 'src/web/features/instruments/runtime.ts'], platform: 'browser', format: 'iife', globalName: 'AugmentrInstruments', minify: true, write: false })
    .then(result => result.outputFiles[0]!.text);
}
export async function portableAssets() {
  const [script, loader, binary, modelBytes] = await Promise.all([
    instrumentBundle(), readFile(vision + 'vision_wasm_internal.js'),
    readFile(vision + 'vision_wasm_internal.wasm'), readFile(model)
  ]);
  return { script, loader: loader.toString('base64'), binary: binary.toString('base64'), model: modelBytes.toString('base64') };
}
export { vision, model };
